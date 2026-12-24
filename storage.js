// Хранение в памяти браузера и сохранение файлов
(()=>{
  const listeners={};
  const key=n=>'bar-'+n;
  const read=n=>JSON.parse(localStorage.getItem(key(n))||'{}');
  const emit=(n,data)=>(listeners[n]||[]).forEach(cb=>cb({docs:Object.entries(data).map(([id,v])=>({id,data:()=>v}))}));
  const change=async(n,fn)=>{const d=read(n);fn(d);localStorage.setItem(key(n),JSON.stringify(d));emit(n,d)};
  const db={collection:n=>({
    doc:id=>({set:v=>change(n,d=>{d[id]=v}),delete:()=>change(n,d=>{delete d[id]})}),
    onSnapshot:(cb,err)=>{(listeners[n]=listeners[n]||[]).push(cb);setTimeout(()=>{try{emit(n,read(n))}catch(e){err&&err(e)}})}
  })};
  const downloads={save:async({filename,data})=>{
    const file=new File([data],filename,{type:filename.endsWith('.csv')?'text/csv':'application/json'});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')throw e}
      return;
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }};
  // Синхронизация через Firebase, если заполнен config.js
  const say=t=>{document.getElementById('status').textContent=t};
  const cloud=async cfg=>{
    const url=n=>'https://www.gstatic.com/firebasejs/10.12.2/firebase-'+n+'.js';
    const [A,U,F]=await Promise.all(['app','auth','firestore'].map(n=>import(url(n))));
    const app=A.initializeApp(cfg), auth=U.getAuth(app);
    await auth.authStateReady();
    if(!auth.currentUser)await login(auth,U);
    const fs=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
    const bad=()=>say('Нет доступа к базе или не сохранилось. Проверь правила Firestore.');
    // Не ждём ответа сервера: без интернета запись уйдёт позже
    const send=p=>{p.catch(bad);return Promise.resolve()};
    return {collection:n=>({
      doc:id=>({set:v=>send(F.setDoc(F.doc(fs,n,id),v)),delete:()=>send(F.deleteDoc(F.doc(fs,n,id)))}),
      onSnapshot:(cb,err)=>F.onSnapshot(F.collection(fs,n),cb,err)
    })};
  };
  const login=(auth,U)=>new Promise(done=>{
    const d=document.createElement('dialog');
    d.innerHTML='<label>Почта<input id="le" type="email" autocomplete="username"></label><label>Пароль<input id="lp" type="password" autocomplete="current-password"></label><p id="lm"></p><button class="main">Войти</button>';
    d.addEventListener('cancel',e=>e.preventDefault());
    document.body.append(d);d.showModal();
    d.querySelector('button').onclick=async()=>{
      try{await U.signInWithEmailAndPassword(auth,d.querySelector('#le').value.trim(),d.querySelector('#lp').value);d.remove();done()}
      catch{d.querySelector('#lm').textContent='Не пустило. Проверь почту, пароль и интернет.'}
    };
  });
  const synced=!!window.FIREBASE_CONFIG.apiKey;
  let ready;
  window.platform={synced,use:async n=>{
    if(n!=='db')return downloads;
    if(!synced)return db;
    return ready||(ready=cloud(window.FIREBASE_CONFIG).catch(()=>{say('Не получилось подключиться. Проверь интернет и открой заново.');return new Promise(()=>{})}));
  }};
})();
