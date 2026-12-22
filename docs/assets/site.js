const cards=document.getElementById('cards');
if(cards){
 const sort=document.getElementById('sort');
 const filters=[...document.querySelectorAll('[data-filter]')];
 let category='All';
 const refresh=()=>{
  const selected=sort.value;
  const items=[...cards.children];
  items.sort((a,b)=>selected==='cost'||selected==='id'?Number(a.dataset[selected])-Number(b.dataset[selected]):Number(b.dataset[selected])-Number(a.dataset[selected]));
  for(const item of items){item.hidden=category!=='All'&&item.dataset.category!==category;cards.append(item)}
 };
 sort.addEventListener('change',refresh);
 for(const button of filters)button.addEventListener('click',()=>{category=button.dataset.filter;for(const b of filters)b.setAttribute('aria-pressed',String(b===button));refresh()});
}
