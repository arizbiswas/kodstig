// SQLite i en egen Web Worker. Laddas först när en SQL-övning körs. WebAssembly-filen
// ligger i appens egna filer, så inget hämtas från någon annan.
import initSqlJs from 'sql.js/dist/sql-wasm.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { execSql, describeTables, sqlError } from './sql.js';

let ready = null;
const load = () => (ready ||= initSqlJs({ locateFile: () => wasmUrl }));

self.onmessage = async (e) => {
  const { id, op, setup, code, check } = e.data || {};
  let res;
  try {
    const SQL = await load();
    res = op === 'tables' ? { tables: describeTables(SQL, setup || '') } : execSql(SQL, { setup, code: String(code || ''), check });
  } catch (err) {
    res = { columns: [], rows: [], error: sqlError(err) };
  }
  self.postMessage({ id, res });
};
