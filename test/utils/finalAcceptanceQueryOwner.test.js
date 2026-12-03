import { afterEach, describe, expect, it } from 'vitest';
import { queryClientInstance, setQueryCacheOwner } from '../../src/lib/query-client.js';
import { readFileSync } from 'node:fs';

afterEach(()=>{setQueryCacheOwner(null);queryClientInstance.clear();});
describe('account-scoped shared query cache',()=>{
  it('clears unscoped records before another account becomes active',()=>{
    setQueryCacheOwner('synthetic-a');
    queryClientInstance.setQueryData(['moodEntries'],[{id:'a'}]);
    queryClientInstance.setQueryData(['todayFlow'],{id:'a-flow'});
    expect(setQueryCacheOwner('synthetic-a')).toBe(false);
    expect(queryClientInstance.getQueryData(['todayFlow'])).toEqual({id:'a-flow'});
    expect(setQueryCacheOwner('synthetic-b')).toBe(true);
    expect(queryClientInstance.getQueryData(['todayFlow'])).toBeUndefined();
    expect(queryClientInstance.getQueryData(['moodEntries'])).toBeUndefined();
  });
  it('cancels an unresolved query from an earlier account',async()=>{
    setQueryCacheOwner('synthetic-a');
    let resolve;
    const pending=queryClientInstance.fetchQuery({queryKey:['goals'],queryFn:()=>new Promise(r=>{resolve=r;})}).catch(()=>null);
    setQueryCacheOwner('synthetic-b');
    queryClientInstance.setQueryData(['goals'],[{id:'b'}]);
    resolve([{id:'a'}]);await pending;
    expect(queryClientInstance.getQueryData(['goals'])).toEqual([{id:'b'}]);
  });
  it('clears the cache after definitive sign-out and is wired before auth commit',()=>{
    setQueryCacheOwner('synthetic-a');
    queryClientInstance.setQueryData(['journal'],['a']);
    setQueryCacheOwner(null);
    expect(queryClientInstance.getQueryData(['journal'])).toBeUndefined();
    const auth=readFileSync('src/lib/AuthContext.jsx','utf8');
    expect(auth.indexOf('setQueryCacheOwner(currentUser.id)')).toBeLessThan(auth.indexOf('setUser(currentUser)'));
    expect(auth.match(/setQueryCacheOwner\(null\)/g)).toHaveLength(3);
  });
});
