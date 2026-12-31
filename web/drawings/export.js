import {plates} from './catalog.js?v=47';
import {render} from './atlas.js?v=47';

export function saveSVG(plate,svg){
  const file=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(file);
  link.download=plate.no+' '+plate.caption+'.svg';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

// Never print a screenshot of the zoomed viewport. Keep the viewBox, original
// physical page size and local symbol references, with distinct IDs for print.
export function printTools(current){
  let batch;
  function clear(){
    batch?.remove();
    batch=null;
  }
  function prepare(all=false){
    clear();
    batch=document.createElement('div');
    batch.className='atlas-print';
    batch.setAttribute('aria-hidden','true');
    const {plate,svg}=current();
    const pages=all?plates:[plate];
    for(const item of pages){
      const content=all?render(item).markup:svg.outerHTML;
      const page=document.createElement('div');
      page.innerHTML=content.replaceAll(item.no+'-','print-'+item.no+'-');
      batch.append(page);
    }
    document.body.append(batch);
  }
  const prepareSingle=()=>{if(!batch)prepare()};
  window.addEventListener('beforeprint',prepareSingle);
  window.addEventListener('afterprint',clear);
  return {
    print(all){
      prepare(all);
      window.print();
    },
    destroy(){
      window.removeEventListener('beforeprint',prepareSingle);
      window.removeEventListener('afterprint',clear);
      clear();
    }
  };
}
