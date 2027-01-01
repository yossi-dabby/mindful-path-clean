import { expect, it } from 'vitest';
import { publicName, containsContact, reportLink, hideKey, safetyCopy } from '../../src/components/community/communitySafety';

it.each(['he','fr','it','de','pt','en','es'])('provides all safety labels in %s', locale => {
  const fields = Object.values(safetyCopy(locale));
  expect(fields.length).toBe(11);
  expect(fields.every(Boolean)).toBe(true);
  if (locale !== 'en') expect(fields[0]).not.toBe(safetyCopy('en').guide);
});
it.each(['qa@example.test', 'Name <qa@example.test>', '054-000-0000', '', null, {}])('avoids a contact fallback %#', name => {
  expect(publicName(name, 'Member')).toBe('Member');
});
it('checks public attributes only and keeps ordinary dates, names and counts', () => {
  expect(publicName(' טל ', 'Member')).toBe('טל');
  expect(containsContact({ title: '2026-12-31', content:'Day 7', tags:['help'] })).toBe(false);
  for (const text of ['QA+1@example.test', '+1 (202) 555-0158', '050 000 0000']) {
    for (const data of [{title:text},{content:text},{tags:[text]}]) expect(containsContact(data)).toBe(true);
  }
});
it('uses only a validated post reference and never an author, title or body', () => {
  expect(reportLink('post-3', 'inbox@example.test')).toBe('mailto:inbox@example.test?subject=Community%20report%20%23post-3');
  for (const value of ['temp-2', 'qa@example.test','x\nbcc:someone', 'x&body=secret', null]) {
    expect(reportLink(value, 'inbox@example.test')).toBeNull();
  }
});
it('isolates members and anonymous items, while named author posts can be muted together', () => {
  const p = {id:'post1', created_by_id:'author1', created_by:'qa@example.test'};
  expect(hideKey('u1', p)).not.toBe(hideKey('u2', p));
  expect(hideKey('u1', p)).toBe(hideKey('u1', {...p,id:'post2'}));
  const anonymous = {...p,is_anonymous:true};
  expect(hideKey('u1',anonymous)).not.toContain('author1');
  expect(hideKey('u1',anonymous)).not.toBe(hideKey('u1',{...anonymous,id:'post2'}));
  expect(hideKey('u1',{...p,created_by_id:null})).not.toContain('@');
  expect(hideKey(null,p)).toBeNull();
});
