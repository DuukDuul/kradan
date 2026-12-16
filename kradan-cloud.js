(() => {
  // Use the Project URL and browser publishable key from Supabase's Connect panel.
  const projectUrl = 'https://gptstkabxmhhvscqcmuc.supabase.co';
  const publishableKey = 'sb_publishable_rcl4REI5nndOjp8wN2McyQ_raFVqDFP';
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(projectUrl) && publishableKey.startsWith('sb_publishable_');
  let clientPromise;

  function client() {
    if (!configured) throw new Error('Cloud sync is not configured for this site.');
    if (!clientPromise) {
      clientPromise = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.95.3/+esm')
        .then(({createClient}) => createClient(projectUrl, publishableKey, {auth: {detectSessionInUrl: false}}))
        .catch(error => { clientPromise = null; throw error; });
    }
    return clientPromise;
  }

  function readResult(result) {
    if (result.error) throw result.error;
    return result.data;
  }

  async function getSession() {
    return readResult(await (await client()).auth.getSession()).session;
  }

  async function signIn(email, password) {
    return readResult(await (await client()).auth.signInWithPassword({email, password})).session;
  }

  async function signOut() {
    readResult(await (await client()).auth.signOut({scope: 'local'}));
  }

  async function getWorkspace(userId, revision) {
    let query = (await client()).from('kradan_workspaces').select('revision,payload').eq('user_id', userId);
    if (revision) query = query.neq('revision', revision);
    return readResult(await query.maybeSingle());
  }

  async function saveWorkspace(userId, payload, expectedRevision) {
    const revision = crypto.randomUUID();
    const saved = readResult(await (await client()).rpc('kradan_save_workspace', {
      expected_owner: userId,
      expected_revision: expectedRevision,
      new_revision: revision,
      new_payload: payload
    }));
    return saved ? revision : null;
  }

  window.KradanCloud = {configured, projectUrl, getSession, signIn, signOut, getWorkspace, saveWorkspace};
})();
