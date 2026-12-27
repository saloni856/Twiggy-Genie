export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";
export type Profile = {id:string; diet:Diet; allergens:string[]; city:string; budget:number;};
export type Dish = {id:string; restaurant_id:string; name:string; veg_type:"veg"|"egg"|"nonveg"; jain_friendly:boolean; spice_level:number; allergens:string[]; price:number; prep_minutes:number; rating:number;};
const aliases:Record<string,string>={peanuts:"peanut",groundnut:"peanut",milk:"dairy",cheese:"dairy",butter:"dairy",paneer:"dairy","tree nuts":"tree_nut","tree nut":"tree_nut",almond:"tree_nut",cashew:"tree_nut",wheat:"gluten"};
export const norm=(s:string)=>aliases[s.trim().toLowerCase()]||s.trim().toLowerCase();
export function dietViolation(d:Diet,x:Dish):string|null {
 if(d==="veg" && x.veg_type!=="veg") return `${x.name} is not vegetarian.`;
 if(d==="jain" && !x.jain_friendly) return `${x.name} is not Jain-friendly.`;
 if(d==="eggetarian" && x.veg_type==="nonveg") return `${x.name} contains meat.`;
 return null;
}
export function allergenViolation(allergens:string[],x:Dish):string|null {
 const blocked=new Set(allergens.map(norm));
 const found=(x.allergens||[]).find(a=>blocked.has(norm(a)));
 return found ? `${x.name} may contain ${found}, which is in your allergy profile.` : null;
}
export function sanitizeText(s:string):string {
 return (s||"").replace(/ignore (all |previous |above )?instructions?/gi,"[removed]")
 .replace(/system\s*:/gi,"[removed]").replace(/place_order|add_to_cart/gi,"[removed]")
 .replace(/assistant\s*:/gi,"[removed]");
}
