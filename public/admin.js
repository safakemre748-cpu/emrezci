const $ = s => document.querySelector(s);
const loginBox=$("#loginBox"), dash=$("#dashboard");
async function refresh() {
  const r=await fetch("/api/products"); const items=await r.json(); const root=$("#adminProducts"); root.innerHTML="";
  if(!items.length){root.textContent="Henüz ürün yok.";return;}
  items.forEach(p=>{const row=document.createElement("div");row.className="admin-row";const info=document.createElement("span");info.textContent=`${p.title} — ${new Intl.NumberFormat("tr-TR").format(p.price)} TL`;const del=document.createElement("button");del.className="btn danger";del.textContent="Sil";del.onclick=async()=>{if(confirm("Bu ilan silinsin mi?")){await fetch("/api/products/"+p.id,{method:"DELETE"});refresh();}};row.append(info,del);root.append(row);});
}
$("#loginForm").addEventListener("submit",async e=>{e.preventDefault();const r=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("#password").value})});const d=await r.json();if(!r.ok){$("#loginMsg").textContent=d.error;return;}loginBox.classList.add("hidden");dash.classList.remove("hidden");refresh();});
$("#logout").onclick=async()=>{await fetch("/api/logout",{method:"POST"});location.reload();};
$("#productForm").addEventListener("submit",async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));data.price=Number(data.price);const r=await fetch("/api/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const d=await r.json();$("#productMsg").textContent=r.ok?"Ürün eklendi.":(d.error||"Hata oluştu.");if(r.ok){e.currentTarget.reset();refresh();}});
