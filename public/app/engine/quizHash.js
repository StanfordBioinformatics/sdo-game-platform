/* SDO quiz-answer fingerprint verifier.  This is casual answer-key obfuscation,
 * NOT secure assessment validation: all browser code/data are under learner control.
 * Store/verify trusted completion records on a server when they matter. */
(function(root){
  'use strict';
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  const rotr = (v,n) => (v >>> n) | (v << (32-n));
  // Synchronous SHA-256 is used because the existing game renderer/onclick
  // handlers grade immediately, and must still work with no network access.
  function sha256(text){
    const bytes = new TextEncoder().encode(String(text));
    const len = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(len);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    const bitLength = bytes.length * 8;
    view.setUint32(len-8, Math.floor(bitLength / 0x100000000));
    view.setUint32(len-4, bitLength >>> 0);
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    for(let off=0; off<len; off+=64){
      const w = new Uint32Array(64);
      for(let i=0;i<16;i++) w[i]=view.getUint32(off + i*4);
      for(let i=16;i<64;i++){
        const a=w[i-15], b=w[i-2];
        const s0=rotr(a,7)^rotr(a,18)^(a>>>3);
        const s1=rotr(b,17)^rotr(b,19)^(b>>>10);
        w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;
      }
      let [a,b,c,d,e,f,g,h]=H;
      for(let i=0;i<64;i++){
        const s1=rotr(e,6)^rotr(e,11)^rotr(e,25);
        const ch=(e&f)^(~e&g);
        const t1=(h+s1+ch+K[i]+w[i])>>>0;
        const s0=rotr(a,2)^rotr(a,13)^rotr(a,22);
        const maj=(a&b)^(a&c)^(b&c);
        const t2=(s0+maj)>>>0;
        h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
      }
      for(const [i,v] of [a,b,c,d,e,f,g,h].entries()) H[i]=(H[i]+v)>>>0;
    }
    return H.map(v=>v.toString(16).padStart(8,'0')).join('');
  }
  function correctIndex(q){
    const choices = q?.choices || q?.options;
    const prompt = q?.prompt ?? q?.question;
    if(!Array.isArray(choices)||!choices.length||typeof prompt !== 'string'||
      !/^[0-9a-f]{32}$/.test(q?.answerSalt||'')||!/^[0-9a-f]{64}$/.test(q?.answerHash||'')){
      throw new Error('Missing/invalid quiz fingerprint; refusing to grade.');
    }
    let match=-1;
    for(let i=0;i<choices.length;i++){
      if(sha256(`${q.answerSalt}\0${prompt}\0${choices[i]}`)===q.answerHash){
        if(match>=0) throw new Error('Ambiguous quiz fingerprint; refusing to grade.');
        match=i;
      }
    }
    if(match<0) throw new Error('Quiz fingerprint does not match content; refusing to grade.');
    return match;
  }
  root.OMICS_QUIZ_HASH = Object.freeze({sha256, correctIndex});
})(window);
