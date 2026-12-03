import type {Person} from './domain';

export function scoreOrder(a:number|undefined,b:number|undefined){return a===undefined?(b===undefined?0:1):b===undefined?-1:b-a;}
export function filterAthleteMetrics(people:Person[],filters:{tags:string[];spi:string;api:string;competition:string;sort:string}){
 const minimum=(score:number|undefined,value:string)=>!value||/^\d{1,3}$/.test(value)&&Number(value)<=100&&score!==undefined&&score>=Number(value);
 const rows=people.filter(p=>filters.tags.every(tag=>(p.profile.tags||[]).includes(tag as any))&&minimum(p.index?.dimensions.SPI.score,filters.spi)&&minimum(p.index?.dimensions.API.score,filters.api)&&(!filters.competition||p.profile.competitions.some(c=>c.sport===filters.competition)));
 if(['spi','api'].includes(filters.sort)){const dimension=filters.sort==='spi'?'SPI':'API';rows.sort((a,b)=>scoreOrder(a.index?.dimensions[dimension].score,b.index?.dimensions[dimension].score));}
 return rows;
}
