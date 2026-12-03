import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Star, Store, Users, ClipboardList, LogOut, Search, ShieldCheck, UserRound, RefreshCw } from 'lucide-react';

const emptyForm = { name:'', email:'', address:'', password:'' };
function Stars({ value }) {
  const n = Number(value || 0);
  return <span className="stars" aria-label={`${n} out of 5`}>{[1,2,3,4,5].map(i => <Star key={i} size={15} fill={i <= Math.round(n) ? 'currentColor' : 'none'} />)} <small>{value == null ? 'No ratings' : n.toFixed(2)}</small></span>;
}
function App() {
  const [token,setToken] = useState(localStorage.getItem('sr_token') || '');
  const [user,setUser] = useState(JSON.parse(localStorage.getItem('sr_user') || 'null'));
  const [mode,setMode] = useState('login');
  const [form,setForm] = useState(emptyForm);
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(false);
  const [search,setSearch] = useState('');
  const [stores,setStores] = useState([]);
  const [dashboard,setDashboard] = useState(null);
  const [adminUsers,setAdminUsers] = useState([]);
  const [adminStores,setAdminStores] = useState([]);
  const [newUser,setNewUser] = useState({...emptyForm,role:'USER'});
  const [newStore,setNewStore] = useState({name:'',email:'',address:'',ownerId:''});
  const [adminTab,setAdminTab] = useState('overview');
  const [ownerData,setOwnerData] = useState(null);

  const setField = (setter,key,value) => setter(prev => ({...prev,[key]:value}));
  function logout() {
    localStorage.removeItem('sr_token'); localStorage.removeItem('sr_user');
    setToken(''); setUser(null); setDashboard(null); setMessage('You have been logged out.');
  }
  async function loadData(currentUser=user,currentToken=token) {
    if (!currentUser || !currentToken) return;
    try {
      if (currentUser.role === 'USER') {
        const data = await api(`/stores?search=${encodeURIComponent(search)}`,{token:currentToken});
        setStores(data.stores);
      } else if (currentUser.role === 'ADMIN') {
        const [dash,users,storeList] = await Promise.all([
          api('/admin/dashboard',{token:currentToken}),
          api('/admin/users',{token:currentToken}),
          api('/admin/stores',{token:currentToken})
        ]);
        setDashboard(dash); setAdminUsers(users.users); setAdminStores(storeList.stores);
      } else if (currentUser.role === 'OWNER') {
        setOwnerData(await api('/owner/dashboard',{token:currentToken}));
      }
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { if(token && user) loadData(user,token); }, [token,user]);
  useEffect(() => { if(token && user?.role==='USER') loadData(user,token); }, [search]);

  async function submitAuth(e) {
    e.preventDefault(); setError(''); setMessage(''); setLoading(true);
    try {
      if (mode === 'register') {
        await api('/auth/register',{method:'POST',body:JSON.stringify(form)});
        setMessage('Account created. Please log in.'); setMode('login'); setForm(emptyForm);
      } else {
        const data = await api('/auth/login',{method:'POST',body:JSON.stringify({email:form.email,password:form.password})});
        localStorage.setItem('sr_token',data.token); localStorage.setItem('sr_user',JSON.stringify(data.user));
        setToken(data.token); setUser(data.user); setMessage(`Welcome, ${data.user.name}!`); setForm(emptyForm);
      }
    } catch(e) { setError(e.message); } finally { setLoading(false); }
  }
  async function rateStore(storeId,rating) {
    setError(''); setMessage('');
    try { await api('/ratings',{token,method:'POST',body:JSON.stringify({storeId,rating})}); setMessage('Your rating has been saved.'); await loadData(); }
    catch(e) { setError(e.message); }
  }
  async function createUser(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      await api('/admin/users',{token,method:'POST',body:JSON.stringify(newUser)});
      setMessage('User created successfully.'); setNewUser({...emptyForm,role:'USER'}); await loadData();
    } catch(e) { setError(e.message); }
  }
  async function createStore(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      await api('/stores',{token,method:'POST',body:JSON.stringify({...newStore,ownerId:newStore.ownerId ? Number(newStore.ownerId) : null})});
      setMessage('Store created successfully.'); setNewStore({name:'',email:'',address:'',ownerId:''}); await loadData();
    } catch(e) { setError(e.message); }
  }

  if (!token || !user) return <main className="auth-shell">
    <section className="auth-card">
      <div className="brand-mark"><Store size={25}/></div>
      <p className="eyebrow">STORE RATING PLATFORM</p>
      <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="muted">{mode === 'login' ? 'Sign in to continue to your dashboard.' : 'Join the platform and rate your favourite stores.'}</p>
      {error && <div className="alert error">{error}</div>}{message && <div className="alert success">{message}</div>}
      <form onSubmit={submitAuth} className="form-stack">
        {mode === 'register' && <>
          <label>Full name<input required minLength="20" maxLength="60" value={form.name} onChange={e=>setField(setForm,'name',e.target.value)} placeholder="Name (20–60 characters)"/></label>
          <label>Address<textarea required maxLength="400" value={form.address} onChange={e=>setField(setForm,'address',e.target.value)} placeholder="Your address"/></label>
        </>}
        <label>Email address<input type="email" required value={form.email} onChange={e=>setField(setForm,'email',e.target.value)} placeholder="you@example.com"/></label>
        <label>Password<input type="password" required minLength="8" maxLength="16" value={form.password} onChange={e=>setField(setForm,'password',e.target.value)} placeholder="8–16 characters"/></label>
        {mode === 'register' && <small className="hint">Use at least one uppercase letter and one special character.</small>}
        <button className="primary full" disabled={loading}>{loading?'Please wait…':mode==='login'?'Sign in':'Create account'}</button>
      </form>
      <p className="switch-auth">{mode==='login'?'New to the platform?':'Already have an account?'} <button className="text-button" onClick={()=>{setMode(mode==='login'?'register':'login');setError('');setMessage('');}}> {mode==='login'?'Create account':'Sign in'}</button></p>
      <p className="hint">Admin and owner accounts are created by an administrator.</p>
    </section>
  </main>;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Store size={22}/></span><span>Rate<span className="brand-light">Space</span></span></div>
      <div className="profile-mini"><div className="avatar">{user.name?.charAt(0)?.toUpperCase()}</div><div><strong>{user.name}</strong><small>{user.role}</small></div></div>
      <div className="side-label">WORKSPACE</div>
      {user.role==='USER' && <button className="nav-item active"><Store size={18}/> Browse stores</button>}
      {user.role==='ADMIN' && <>
        <button className={`nav-item ${adminTab==='overview'?'active':''}`} onClick={()=>setAdminTab('overview')}><ClipboardList size={18}/> Overview</button>
        <button className={`nav-item ${adminTab==='users'?'active':''}`} onClick={()=>setAdminTab('users')}><Users size={18}/> Users</button>
        <button className={`nav-item ${adminTab==='stores'?'active':''}`} onClick={()=>setAdminTab('stores')}><Store size={18}/> Stores</button>
        <button className={`nav-item ${adminTab==='create'?'active':''}`} onClick={()=>setAdminTab('create')}><ShieldCheck size={18}/> Add records</button>
      </>}
      {user.role==='OWNER' && <button className="nav-item active"><Star size={18}/> Store dashboard</button>}
      <div className="sidebar-bottom"><button className="nav-item logout" onClick={logout}><LogOut size={18}/> Sign out</button></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><p className="eyebrow">YOUR WORKSPACE</p><h1>{user.role==='ADMIN'?'Administrator dashboard':user.role==='OWNER'?'Store owner dashboard':'Discover stores'}</h1></div><div className="top-actions"><span className="role-pill">{user.role}</span><button className="icon-button" title="Refresh data" onClick={()=>loadData()}><RefreshCw size={17}/></button></div></header>
      {error && <div className="alert error">{error}<button onClick={()=>setError('')}>×</button></div>}
      {message && <div className="alert success">{message}<button onClick={()=>setMessage('')}>×</button></div>}

      {user.role==='USER' && <>
        <section className="welcome-panel"><div><p className="eyebrow light">YOUR OPINION MATTERS</p><h2>Find a store. Share your experience.</h2><p>Rate stores from 1 to 5 and help others make informed decisions.</p></div><div className="welcome-icon"><Star size={42}/></div></section>
        <div className="section-heading"><div><h2>Registered stores</h2><p className="muted">Browse stores and manage your ratings.</p></div><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or address"/></div></div>
        <div className="store-grid">{stores.map(store=><article className="store-card" key={store.id}><div className="store-icon"><Store size={22}/></div><span className="store-id">STORE #{store.id}</span><h3>{store.name}</h3><p className="muted address">{store.address}</p><div className="rating-row"><span className="muted">Overall rating</span><Stars value={store.overallRating}/></div><div className="rating-control"><div><strong>Your rating</strong><small>{store.userRating ? `You rated this ${store.userRating}/5`:'You have not rated yet'}</small></div><select aria-label={`Rate ${store.name}`} value={store.userRating || ''} onChange={e=>e.target.value && rateStore(store.id,Number(e.target.value))}><option value="" disabled>Rate store</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} {n===1?'star':'stars'}</option>)}</select></div></article>)}
          {!stores.length && <div className="empty-state"><Store size={30}/><h3>No stores found</h3><p>Try another search or check back later.</p></div>}</div>
      </>}

      {user.role==='ADMIN' && <>
        {adminTab==='overview' && <><div className="stat-grid">{[{label:'Total users',value:dashboard?.totalUsers,icon:Users},{label:'Registered stores',value:dashboard?.totalStores,icon:Store},{label:'Ratings submitted',value:dashboard?.totalRatings,icon:Star}].map(s=><div className="stat-card" key={s.label}><div className="stat-icon"><s.icon size={21}/></div><p>{s.label}</p><strong>{s.value ?? '—'}</strong><span className="stat-foot">Platform total</span></div>)}</div><div className="panel"><div className="panel-heading"><div><h2>Recently registered stores</h2><p className="muted">Store directory overview</p></div><button className="secondary" onClick={()=>setAdminTab('stores')}>View all stores</button></div><DataTable columns={['Name','Email','Address','Rating']} rows={adminStores.slice(0,5).map(s=>[s.name,s.email,s.address,s.rating ?? 'No ratings'])}/></div></>}
        {adminTab==='users' && <div className="panel"><div className="panel-heading"><div><h2>Platform users</h2><p className="muted">Registered users, owners and administrators.</p></div></div><DataTable columns={['Name','Email','Address','Role','Store rating']} rows={adminUsers.map(u=>[u.name,u.email,u.address,u.role,u.storeRating ?? '—'])}/></div>}
        {adminTab==='stores' && <div className="panel"><div className="panel-heading"><div><h2>Store directory</h2><p className="muted">All registered stores and their average rating.</p></div></div><DataTable columns={['Name','Email','Address','Average rating']} rows={adminStores.map(s=>[s.name,s.email,s.address,s.rating ?? 'No ratings'])}/></div>}
        {adminTab==='create' && <div className="two-col"><div className="panel"><h2>Create user</h2><p className="muted">Add a user, administrator or store owner.</p><form className="form-stack" onSubmit={createUser}><label>Name<input required minLength="20" maxLength="60" value={newUser.name} onChange={e=>setField(setNewUser,'name',e.target.value)}/></label><label>Email<input type="email" required value={newUser.email} onChange={e=>setField(setNewUser,'email',e.target.value)}/></label><label>Address<textarea required maxLength="400" value={newUser.address} onChange={e=>setField(setNewUser,'address',e.target.value)}/></label><label>Password<input type="password" required minLength="8" maxLength="16" value={newUser.password} onChange={e=>setField(setNewUser,'password',e.target.value)}/></label><label>Role<select value={newUser.role} onChange={e=>setField(setNewUser,'role',e.target.value)}><option value="USER">Normal User</option><option value="OWNER">Store Owner</option><option value="ADMIN">System Administrator</option></select></label><button className="primary">Create user</button></form></div><div className="panel"><h2>Add store</h2><p className="muted">Register a new store on the platform.</p><form className="form-stack" onSubmit={createStore}><label>Store name<input required maxLength="120" value={newStore.name} onChange={e=>setField(setNewStore,'name',e.target.value)}/></label><label>Store email<input type="email" required value={newStore.email} onChange={e=>setField(setNewStore,'email',e.target.value)}/></label><label>Address<textarea required maxLength="400" value={newStore.address} onChange={e=>setField(setNewStore,'address',e.target.value)}/></label><label>Owner user ID (optional)<input type="number" min="1" value={newStore.ownerId} onChange={e=>setField(setNewStore,'ownerId',e.target.value)} placeholder="Create owner first"/></label><button className="primary">Create store</button></form></div></div>}
      </>}

      {user.role==='OWNER' && <>{ownerData?.averages?.length ? <div className="stat-grid">{ownerData.averages.map(s=><div className="stat-card" key={s.storeId}><div className="stat-icon"><Store size={21}/></div><p>{s.name}</p><strong>{s.averageRating ?? '—'}</strong><span className="stat-foot">{s.ratingCount} ratings</span></div>)}</div>:<div className="empty-state"><Store size={30}/><h3>No stores assigned</h3><p>Ask an administrator to assign a store to your owner account.</p></div>}<div className="panel"><div className="panel-heading"><div><h2>Ratings from customers</h2><p className="muted">See who rated your store and their score.</p></div></div><DataTable columns={['Store','Customer','Email','Rating','Last updated']} rows={(ownerData?.ratings||[]).map(r=>[r.storeName,r.userName,r.userEmail,`${r.rating}/5`,new Date(r.updatedAt).toLocaleDateString()])}/></div></>}
      <footer className="footer">RateSpace <span>•</span> FullStack Intern Coding Challenge</footer>
    </main>
  </div>;
}
function DataTable({columns,rows}) {
  if (!rows.length) return <div className="table-empty">No records to display.</div>;
  return <div className="table-wrap"><table><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{String(cell ?? '—')}</td>)}</tr>)}</tbody></table></div>;
}
export default App;
