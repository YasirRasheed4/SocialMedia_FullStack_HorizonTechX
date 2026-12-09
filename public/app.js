const AUTH = { logo: `${icon('circle', 28)} Circle`, headline: 'Share what you are working on.', sub: 'Post updates, follow people you like and join the conversation.',
  points: ['Post short updates in seconds', 'Follow people to build your feed', 'Like and comment on any post'] };
let feedType = 'all', openC = new Set(), editing = false;
const route = () => location.hash.slice(1).split('/');
const ulink = u => `<a href="#user/${esc(u.username)}"><b>${esc(u.name)}</b></a>`;

function shell() {
  leaveAuth(); $('#nav').hidden = true;
  if ($('#sx')) return;
  $('#app').innerHTML = `<div class="sx" id="sx"><aside class="sidebar"><a class="brand" href="#">${icon('circle', 28)} Circle</a><nav id="snav" aria-label="Main"></nav>
    <div class="me">${avatar(me.name, 38)}<div><b>${esc(me.name)}</b><span>@${esc(me.username)}</span></div><button class="iconbtn" onclick="logout()" aria-label="Sign out">${icon('logout')}</button></div></aside>
    <main class="center" id="center"></main><aside class="rail" id="rail"></aside></div>`;
}
function drawNav() {
  const [v, arg] = route();
  const items = [['', 'home', 'Home', v === '' || v === 'following'], ['people', 'users', 'People', v === 'people'], [`user/${me.username}`, 'user', 'Profile', v === 'user' && arg === me.username]];
  $('#snav').innerHTML = items.map(([h, i, l, on]) => `<a href="#${h}" class="${on ? 'on' : ''}">${icon(i, 22)}<span>${l}</span></a>`).join('');
}

const postCard = p => `<article class="card post"><a href="#user/${esc(p.username)}">${avatar(p.name, 44)}</a><div>
  <div class="phead">${ulink(p)}<span class="muted sm">@${esc(p.username)} &middot; ${ago(p.created)}</span>
  ${p.username === me.username ? `<button class="iconbtn del" onclick="removePost(${p.id})" aria-label="Delete post">${icon('trash', 17)}</button>` : ''}</div>
  <p class="ptext">${esc(p.body)}</p>
  <div class="actions"><button class="act ${p.liked ? 'liked' : ''}" onclick="like(${p.id})" aria-pressed="${!!p.liked}" aria-label="Like">${icon('heart')} ${p.likes}</button>
  <button class="act" onclick="toggleC(${p.id})" aria-label="Comments">${icon('comment')} ${p.comments.length}</button></div>
  ${openC.has(p.id) ? `${p.comments.map(c => `<div class="cm"><a href="#user/${esc(c.username)}">${avatar(c.name, 32)}</a><div>${ulink(c)} <span class="muted sm">${ago(c.created)}</span><br>${esc(c.body)}</div></div>`).join('')}
  <form class="cform" onsubmit="comment(event,${p.id})"><input name="body" placeholder="Write a reply" maxlength="300" required aria-label="Write a reply"><button class="btn sm">Reply</button></form>` : ''}</div></article>`;

const like = async id => { await api(`/posts/${id}/like`, 'POST'); render(); };
const removePost = async id => { if (confirm('Delete this post?')) { await api('/posts/' + id, 'DELETE'); toast('Post deleted'); render(); } };
const comment = async (e, id) => { e.preventDefault(); await api(`/posts/${id}/comments`, 'POST', formData(e.target)); render(); };
const toggleC = id => { openC.has(id) ? openC.delete(id) : openC.add(id); render(); };
const follow = async u => { const r = await api(`/users/${u}/follow`, 'POST'); toast(r.following ? `You are following @${u}` : `Unfollowed @${u}`); render(); };
const followBtn = (u, on) => `<button class="btn sm ${on ? 'following' : 'follow'}" onclick="follow('${esc(u)}')">${on ? 'Following' : 'Follow'}</button>`;

async function feed(type) {
  feedType = type;
  const posts = await api('/posts?feed=' + type);
  $('#center').innerHTML = `<nav class="tabbar" aria-label="Feed"><a href="#" class="${type === 'all' ? 'on' : ''}">Everyone</a><a href="#following" class="${type === 'following' ? 'on' : ''}">Following</a></nav>
    <form class="card compose" id="new">${avatar(me.name, 44)}<textarea name="body" id="nb" rows="2" maxlength="500" placeholder="What are you working on?" required aria-label="New post"></textarea>
    <div class="bar"><span class="count" id="cnt">0 / 500</span><button class="btn">Post</button></div></form>
    ${posts.map(postCard).join('') || `<div class="card empty"><h3>${type === 'following' ? 'Nothing here yet' : 'No posts yet'}</h3><p>${type === 'following' ? 'Follow people to see their posts here. <a href="#people" style="color:var(--brand);font-weight:600">Find people</a>' : 'Be the first to post something.'}</p></div>`}`;
  $('#nb').oninput = e => { const n = e.target.value.length; $('#cnt').textContent = n + ' / 500'; $('#cnt').classList.toggle('warn', n > 460); };
  $('#new').onsubmit = async e => { e.preventDefault(); await api('/posts', 'POST', formData(e.target)); toast('Posted'); render(); };
}
async function rail() {
  const users = (await api('/users')).filter(u => !u.following).slice(0, 4);
  $('#rail').innerHTML = `<div class="card box"><h3>Who to follow</h3>${users.map(u => `<div class="sug"><a href="#user/${esc(u.username)}">${avatar(u.name, 40)}</a>
    <div class="who"><b>${esc(u.name)}</b><span>@${esc(u.username)}</span></div>${followBtn(u.username, false)}</div>`).join('') || '<p class="muted sm">You follow everyone here. Invite a friend to join.</p>'}
    <a href="#people" class="muted sm" style="font-weight:600">See everyone</a></div><p class="hint">Circle &middot; built for the Horizon TechX Full Stack Internship</p>`;
}
const views = {
  '': () => feed('all'),
  following: () => feed('following'),
  people: async () => {
    const users = await api('/users');
    $('#center').innerHTML = `<h2 style="padding:4px 6px">People</h2><div class="ppl">${users.map(u => `<div class="card pcardx"><a href="#user/${esc(u.username)}">${avatar(u.name, 52)}</a>
      <div class="who">${ulink(u)}<div class="muted sm">@${esc(u.username)}</div><div class="sm">${esc(u.bio)}</div></div>${followBtn(u.username, u.following)}</div>`).join('')
      || '<div class="card empty"><h3>No one else is here yet</h3><p>Share the link so a friend can sign up.</p></div>'}</div>`;
  },
  user: async name => {
    const u = await api('/users/' + encodeURIComponent(name)), own = u.username === me.username;
    $('#center').innerHTML = `<div class="card" style="--h:${hue(u.name)}"><div class="cover"></div><div class="pro"><div class="row between" style="align-items:flex-end">${avatar(u.name, 92)}
      ${own ? `<button class="btn ghost sm" onclick="editing=!editing;render()">${icon('edit', 15)} ${editing ? 'Cancel' : 'Edit profile'}</button>` : followBtn(u.username, u.isFollowing)}</div>
      <h1>${esc(u.name)}</h1><span class="muted">@${esc(u.username)}</span><p>${esc(u.bio) || '<span class="muted">No bio yet.</span>'}</p>
      <div class="stats"><span><b>${u.posts.length}</b> <span class="muted">posts</span></span><span><b>${u.followers}</b> <span class="muted">followers</span></span><span><b>${u.following}</b> <span class="muted">following</span></span></div>
      ${own && editing ? `<form id="edit" style="display:grid;gap:10px;margin-top:10px"><label>Name<input name="name" value="${esc(u.name)}" maxlength="50" required></label>
        <label>Bio<input name="bio" value="${esc(u.bio)}" maxlength="160" placeholder="Tell people what you do"></label><div><button class="btn">Save profile</button></div></form>` : ''}</div></div>
      ${u.posts.map(postCard).join('') || `<div class="card empty"><h3>No posts yet</h3><p>${own ? 'Share your first update from Home.' : 'Nothing posted so far.'}</p></div>`}`;
    if (own && editing) $('#edit').onsubmit = async e => { e.preventDefault(); await api('/profile', 'PUT', formData(e.target)); editing = false; toast('Profile saved'); await boot(); };
  }
};
async function render() {
  if (!me) return authView(AUTH);
  shell(); drawNav();
  const [v, arg] = route(), y = scrollY;
  if (v !== 'user') editing = false;
  await (views[v] || views[''])(arg);
  await rail();
  scrollTo(0, y);
}
async function boot() { me = (await api('/me')).user; if (!me) return authView(AUTH); $('#app').innerHTML = ''; await render(); }
window.onhashchange = () => { scrollTo(0, 0); render(); };
boot();
