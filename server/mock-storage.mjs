import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
const migration = ['0001_gallery','0002_worksheets','0003_studio','0004_model_reviews'].map(file=>
  readFileSync(new URL('../drizzle/'+file+'.sql',import.meta.url),'utf8')).join('\n');

export function mockStorage() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(migration);
  const objects = new Map();
  const env = {
    DB:{
      prepare(s){
        const stmt = sql.prepare(s);
        let params = [];
        return {
          bind(...args){params=args;return this;},
          first(){return stmt.get(...params) ?? null;},
          run(){return stmt.columns().length ? this.all() : {meta:stmt.run(...params)};},
          all(){return {results:stmt.all(...params)};}
        };
      },
      batch(stmts) {
        sql.exec('BEGIN');
        try {const out=stmts.map(x=>x.run()); sql.exec('COMMIT');return out;}
        catch(e){sql.exec('ROLLBACK');throw e;}
      }
    },
    BUCKET:{
      async put(name,data){objects.set(name,data);},
      async get(name){return objects.has(name)?{body:objects.get(name)}:null;},
      async delete(name){objects.delete(name);}
    },
    MODERATOR_EMAIL:"review@example.test",
    PAGES_ORIGIN:"https://example.github.io"
  };
  return {env,objects,sql};
}
