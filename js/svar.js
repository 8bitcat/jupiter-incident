// Svara i tråden (rapporten 19 dec, s3): efter varje segment väljer spelaren ett av tre korta svar – tror, tvivlar eller
// vill vidare. Forumet svarar, och tre segment senare citerar hollow_hour det spelaren skrev. Texterna väljs efter
// segmentet, så att svaren skiftar genom filen. main.js lägger inläggen i allPosts() och visar knapparna i tråden.
const tx = (s) => s;   // markerar texter för tools/i18n-nycklar.mjs; översätts med t() när de visas

export const HALLNING = ['tro', 'tvivel', 'vidare'];
const SVAR = {
  tro: [tx('I heard it too. Something answered them.'), tx("That wasn't a glitch. Look at the timestamps."), tx("They weren't alone up there."),
    tx('I believe them. All of it.'), tx("Something was listening. I'm sure of it."), tx('Same thing on my end. The audio moved.')],
  tvivel: [tx('This is edited. Someone is messing with us.'), tx('Fake. Nobody could pull this off in 2011.'), tx("Lag and compression. That's all it is."),
    tx('Somebody built this to go viral.'), tx("I'll believe it when someone finds the source."), tx('Too clean. Real recordings are messier.')],
  vidare: [tx("Keep decoding. Don't stop now."), tx('Next segment. I need to know.'), tx('Saving everything locally, just in case.'),
    tx('Decoding the next one right now.'), tx("Whatever it is, I'm not stopping."), tx("Who's still awake? Let's do the next one.")],
};
const FORUM = {
  tro: [['kat_static', tx('Same. And it gets clearer the more of the file you open.')], ['orbitalgrief', tx('Thank you. I thought I was the only one.')],
    ['TYZFAN_2011', tx('please be careful. they would want us to be careful.')], ['lurker_77', tx('ok you are scaring me a bit now')],
    ['kat_static', tx('Write down what you heard. Exact words. Before it changes.')], ['orbitalgrief', tx('Then we listen together.')]],
  tvivel: [['lurker_77', tx('finally someone with sense. ARG all the way')], ['kat_static', tx('Maybe. Then explain the 2.9 seconds.')],
    ['orbitalgrief', tx('I wanted it to be fake too.')], ['TYZFAN_2011', tx('Their families would like a word.')],
    ['kat_static', tx('Checked the metadata. Nothing edited. I wish it was.')], ['lurker_77', tx('respect. still opening the next one tho')]],
  vidare: [['orbitalgrief', tx('With you. Post what you get.')], ['kat_static', tx('Careful. Sleep between segments.')],
    ['lurker_77', tx('same lol. one more and then bed')], ['TYZFAN_2011', tx("go. i can't watch it alone")],
    ['kat_static', tx('Mirror your progress somewhere safe.')], ['orbitalgrief', tx('Keep the lights on.')]],
};
export const CITAT = tx('"{0}" – you said that, {handle}. i remember.');
const i = (seg, n) => ((seg * 7) % n + n) % n;
export const svarText = (seg, h) => SVAR[h][i(seg, SVAR[h].length)];
export const forumSvar = (seg, h) => FORUM[h][i(seg + 3, FORUM[h].length)];
