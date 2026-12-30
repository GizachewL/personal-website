const express=require('express'),mongoose=require('mongoose'),http=require('http'),crypto=require('crypto'),path=require('path'),
bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),cookie=require('cookie'),helmet=require('helmet'),rate=require('express-rate-limit'),multer=require('multer'),{Server}=require('socket.io');
const E=process.env;
for(const k of ['MONGODB_URI','JWT_SECRET','MESSAGE_KEY'])if(!E[k])throw Error('Missing '+k);
const {Schema}=mongoose,ID=Schema.Types.ObjectId,model=(n,s)=>mongoose.model(n,new Schema(s,{timestamps:true}));
const User=model('User',{name:String,email:{type:String,unique:true},hash:String,role:{type:String,default:'user'},banned:Boolean});
const File=model('File',{owner:ID,name:String,type:String,data:Buffer});
const KINDS=['book','digital','physical','service','rental','job','barter'];
const Listing=model('Listing',{seller:ID,title:{type:String,required:true,maxlength:100},description:{type:String,maxlength:2000},kind:{type:String,enum:KINDS},price:{type:Number,min:0},currency:{type:String,maxlength:5},location:{type:String,maxlength:80},image:ID,file:ID});
const Order=model('Order',{listing:ID,title:String,buyer:ID,seller:ID,offer:{type:String,maxlength:500},status:{type:String,default:'requested'}});
const Chat=model('Chat',{name:String,members:[ID]});
const Message=model('Message',{chat:ID,sender:ID,body:String,file:ID,fileName:String});
const Ticket=model('Ticket',{name:{type:String,maxlength:80},email:{type:String,maxlength:120},message:{type:String,required:true,maxlength:2000},listing:ID});

const key=crypto.createHash('sha256').update(E.MESSAGE_KEY).digest();
const seal=t=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv),d=Buffer.concat([c.update(t,'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),d]).toString('base64')};
const open=s=>{const b=Buffer.from(s,'base64'),d=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12));d.setAuthTag(b.subarray(12,28));return d.update(b.subarray(28),undefined,'utf8')+d.final('utf8')};

const app=express(),server=http.createServer(app),io=new Server(server);
app.set('trust proxy',1);
app.use(helmet(),express.json({limit:'50kb'}),express.static(path.join(__dirname,'public')));
app.use(rate({windowMs:60000,limit:200}));
const strict=rate({windowMs:900000,limit:20});
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5e6}});
const fail=(s,m)=>{throw Object.assign(Error(m),{status:s})};
const str=v=>typeof v==='string'?v.trim():'';
const userFrom=async c=>{try{const u=await User.findById(jwt.verify(cookie.parse(c||'').t,E.JWT_SECRET).id);return u&&!u.banned?u:null}catch{return null}};
const route=(m,url,...fs)=>app[m]('/api'+url,...fs.map(f=>async(q,r,n)=>{try{await f(q,r,n)}catch(e){n(e)}}));
const auth=async(q,r,n)=>{q.user=await userFrom(q.headers.cookie);q.user?n():r.status(401).json({error:'Please sign in'})};
const admin=(q,r,n)=>['admin','owner'].includes(q.user.role)?n():r.status(403).json({error:'No permission'});
const me=u=>({id:u.id,name:u.name,email:u.email,role:u.role});
const login=(r,u)=>{r.cookie('t',jwt.sign({id:u.id},E.JWT_SECRET,{expiresIn:'7d'}),{httpOnly:true,sameSite:'strict',secure:E.NODE_ENV==='production',maxAge:6048e5});r.json(me(u))};
const save=async(f,owner)=>f&&(await File.create({owner,name:f.originalname,type:f.mimetype,data:f.buffer}))._id;

app.get('/health',(q,r)=>r.send('ok'));
route('post','/register',strict,async(q,r)=>{const name=str(q.body.name).slice(0,40),email=str(q.body.email).toLowerCase(),pw=str(q.body.password);
 if(!name||!/^\S+@\S+\.\S+$/.test(email)||pw.length<10)fail(400,'Enter a name, a valid email and a password of 10+ characters');
 if(await User.exists({email}))fail(400,'That email is already registered');
 login(r,await User.create({name,email,hash:await bcrypt.hash(pw,12)}))});
route('post','/login',strict,async(q,r)=>{const u=await User.findOne({email:str(q.body.email).toLowerCase()});
 if(!u||u.banned||!await bcrypt.compare(str(q.body.password),u.hash))fail(401,'Wrong email or password');login(r,u)});
route('post','/logout',(q,r)=>r.clearCookie('t').json({}));
route('get','/me',auth,(q,r)=>r.json(me(q.user)));
route('get','/export',auth,async(q,r)=>{const id=q.user._id;r.attachment('my-data.json').json({user:me(q.user),listings:await Listing.find({seller:id}),orders:await Order.find({$or:[{buyer:id},{seller:id}]}),messages:(await Message.find({sender:id})).map(m=>({date:m.createdAt,text:open(m.body)}))})});
route('delete','/me',auth,async(q,r)=>{if(q.user.role==='owner')fail(400,'The owner account cannot be deleted');const id=q.user._id;
 await Promise.all([Listing.deleteMany({seller:id}),File.deleteMany({owner:id}),Message.deleteMany({sender:id}),Order.deleteMany({$or:[{buyer:id},{seller:id}]}),Chat.updateMany({},{$pull:{members:id}}),User.deleteOne({_id:id})]);
 io.in('u:'+id).disconnectSockets();r.clearCookie('t').json({})});

route('get','/listings',async(q,r)=>{const f={},s=str(q.query.q).slice(0,50).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 if(KINDS.includes(q.query.kind))f.kind=q.query.kind;if(s)f.title=new RegExp(s,'i');
 r.json(await Listing.find(f).select('-file').sort('-createdAt').limit(100))});
route('post','/listings',auth,upload.fields([{name:'image',maxCount:1},{name:'file',maxCount:1}]),async(q,r)=>{
 const {title,description,kind,price,currency,location}=q.body,img=q.files?.image?.[0];
 if(img&&!/^image\/(png|jpeg|webp|gif)$/.test(img.mimetype))fail(400,'The picture must be PNG, JPEG, WebP or GIF');
 const l=new Listing({seller:q.user._id,title,description,kind,price:price||0,currency,location});await l.validate();
 l.image=await save(img,q.user._id);l.file=await save(q.files?.file?.[0],q.user._id);await l.save();r.json({})});
const drop=async l=>{if(l)await File.deleteMany({_id:{$in:[l.image,l.file].filter(Boolean)}})};
route('delete','/listings/:id',auth,async(q,r)=>{const f={_id:q.params.id};if(q.user.role==='user')f.seller=q.user._id;await drop(await Listing.findOneAndDelete(f));r.json({})});

route('post','/orders',auth,async(q,r)=>{const l=await Listing.findById(str(q.body.listing));if(!l||l.seller.equals(q.user._id))fail(400,'You cannot order this');
 await Order.create({listing:l._id,title:l.title,buyer:q.user._id,seller:l.seller,offer:str(q.body.offer)});r.json({})});
route('get','/orders',auth,async(q,r)=>{const id=q.user._id,os=await Order.find({$or:[{buyer:id},{seller:id}]}).sort('-createdAt').lean();
 for(const o of os){o.mine=o.seller.equals(id);if(!o.mine&&['accepted','completed'].includes(o.status))o.download=(await Listing.findById(o.listing))?.file}r.json(os)});
route('patch','/orders/:id',auth,async(q,r)=>{const o=await Order.findById(q.params.id),s=str(q.body.status),id=q.user._id;
 const ok=o&&((o.seller.equals(id)&&o.status==='requested'&&['accepted','rejected'].includes(s))||(o.buyer.equals(id)&&((o.status==='requested'&&s==='cancelled')||(o.status==='accepted'&&s==='completed'))));
 if(!ok)fail(400,'That change is not allowed');o.status=s;await o.save();r.json({})});

route('get','/files/:id',async(q,r)=>{const f=await File.findById(q.params.id);if(!f)fail(404,'Not found');
 const pub=await Listing.exists({image:f._id});
 if(!pub){const u=await userFrom(q.headers.cookie);if(!u)fail(401,'Please sign in');let ok=f.owner.equals(u._id);
  if(!ok){const m=await Message.findOne({file:f._id});ok=m&&await Chat.exists({_id:m.chat,members:u._id})}
  if(!ok){const ls=await Listing.find({file:f._id});ok=await Order.exists({listing:{$in:ls.map(l=>l._id)},buyer:u._id,status:{$in:['accepted','completed']}})}
  if(!ok)fail(403,'No access');r.attachment(f.name)}
 r.type(pub?f.type:'application/octet-stream').send(f.data)});

const myChat=async q=>await Chat.findOne({_id:q.params.id,members:q.user._id})||fail(404,'Chat not found');
const view=m=>({id:m.id,chat:m.chat,sender:m.sender,text:open(m.body),file:m.file,fileName:m.fileName,at:m.createdAt});
route('get','/chats',auth,async(q,r)=>{const cs=await Chat.find({members:q.user._id}).sort('-updatedAt').lean();
 for(const c of cs){const us=await User.find({_id:{$in:c.members}});c.title=c.name||us.filter(u=>u.id!==q.user.id).map(u=>u.name).join(', ')||'Deleted user'}r.json(cs)});
route('post','/chats',auth,strict,async(q,r)=>{let other;if(q.body.seller)other=await User.find({_id:str(q.body.seller)});
 else other=await User.find({email:{$in:str(q.body.emails).toLowerCase().split(/[,\s]+/).slice(0,50)}});
 const ids=other.map(u=>u._id).filter(i=>!i.equals(q.user._id));if(!ids.length)fail(400,'No matching user found');
 const members=[q.user._id,...ids],name=ids.length>1?str(q.body.name).slice(0,40)||'Group':'';
 const c=(!name&&await Chat.findOne({name:'',members:{$all:members,$size:2}}))||await Chat.create({name,members});r.json({id:c.id})});
route('get','/chats/:id/messages',auth,async(q,r)=>{await myChat(q);r.json((await Message.find({chat:q.params.id}).sort('-createdAt').limit(100)).reverse().map(view))});
route('post','/chats/:id/messages',auth,upload.single('file'),async(q,r)=>{const c=await myChat(q),text=str(q.body.text).slice(0,4000);if(!text&&!q.file)fail(400,'Write a message');
 const m=await Message.create({chat:c._id,sender:q.user._id,body:seal(text),file:await save(q.file,q.user._id),fileName:q.file?.originalname});
 c.updatedAt=new Date();await c.save();io.to(c.members.map(i=>'u:'+i)).emit('changed',c.id);r.json({})});
route('delete','/messages/:id',auth,async(q,r)=>{const m=await Message.findOneAndDelete({_id:q.params.id,sender:q.user._id});
 if(m){if(m.file)await File.deleteOne({_id:m.file});const c=await Chat.findById(m.chat);io.to(c.members.map(i=>'u:'+i)).emit('changed',c.id)}r.json({})});

route('post','/contact',strict,async(q,r)=>{await Ticket.create({name:str(q.body.name),email:str(q.body.email),message:str(q.body.message),listing:q.body.listing||undefined});r.json({})});
route('get','/admin',auth,admin,async(q,r)=>r.json({users:await User.find().select('name email role banned').limit(500),tickets:await Ticket.find().sort('-createdAt').limit(100)}));
route('patch','/admin/users/:id',auth,admin,async(q,r)=>{const u=await User.findById(q.params.id);if(!u||u.role==='owner')fail(400,'Not allowed');
 const owner=q.user.role==='owner';if(!owner&&u.role==='admin')fail(403,'Only the owner can manage admins');
 if(q.body.role){if(!owner||!['user','admin'].includes(q.body.role))fail(403,'Only the owner can grant admin');u.role=q.body.role}
 if(typeof q.body.banned==='boolean')u.banned=q.body.banned;await u.save();if(u.banned)io.in('u:'+u.id).disconnectSockets();r.json({})});

app.use((e,q,r,n)=>{const s=e.status||(['ValidationError','CastError','MulterError'].includes(e.name)?400:500);if(s===500)console.error(e);r.status(s).json({error:s===500?'Server error':e.message})});
io.use(async(s,n)=>{s.user=await userFrom(s.handshake.headers.cookie);n(s.user?undefined:Error('auth'))});
io.on('connection',s=>s.join('u:'+s.user.id));
mongoose.connect(E.MONGODB_URI).then(async()=>{const email=E.OWNER_EMAIL?.toLowerCase();
 if(email&&E.OWNER_PASSWORD?.length>=10&&!await User.exists({role:'owner'}))await User.findOneAndUpdate({email},{name:'Owner',role:'owner',hash:await bcrypt.hash(E.OWNER_PASSWORD,12)},{upsert:true});
 server.listen(E.PORT||3000,()=>console.log('TradeNest running'))});
