const BASE=process.env.API_URL||"http://localhost:3000";
async function main(){
 const s=await fetch(`${BASE}/api/session`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({diet:"veg",allergens:["peanut"],city:"Bengaluru",budget:500})});
 if(!s.ok)throw new Error("API not reachable; start npm run dev:api");
 const {token}=await s.json() as any;const headers={"Content-Type":"application/json",Authorization:`Bearer ${token}`};
 const call=async(name:string,body:any)=>fetch(`${BASE}/api/tools/${name}`,{method:"POST",headers,body:JSON.stringify(body)});
 const bad=await call("add_to_cart",{dish_id:"D0010",quantity:1});console.log("Peanut allergen blocked:",bad.status===400);
 const menu=await call("get_menu",{restaurant_id:"R001"});console.log("Menu endpoint works:",menu.ok);
 const cart=await call("add_to_cart",{dish_id:"D0005",quantity:1});console.log("Safe dish can be added:",cart.ok);
 const preview=await call("preview_order",{});const p=await preview.json() as any;console.log("Order preview created:",preview.ok&&!!p.confirmation_id);
 const invalid=await call("place_order",{confirmation_id:"not-real"});console.log("Invalid confirmation blocked:",invalid.status===400);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
