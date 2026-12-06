// The ninja bow's satin steel (the user, 2026-12-06: light satin grey limbs, brushed, matte enough
// not to glint like chrome), spliced into the scene's shader (render/shader/frag.ts) under FL():
// only the bodies' program runs it, and only the pixels of its layer pay for more than one compare.

/**
 * The layer of satin steel: lit as -1, its colour worked per pixel from what its vertex holds
 * (satin() in bow.ts): its tone in c.x (worn edges lighter), c.x plus where it lies across the
 * limb (metres) in c.y, c.x less SATIN_ALONG times how far along the bow in c.w. Without this code
 * (another program) it shows as the plain grey of its tone. Clear of the polished layers' band
 * round SHINE, whose sky it does not mirror (frag.ts), and of the cards' and BRUSHED's.
 */
export const SATIN = -1.33;
export const SATIN_ALONG = 0.25;

/**
 * Satin steel: two octaves of streaks along the limb, each faded out once a pixel spans it, and the
 * fine dark lines of its laminations every 7 mm across its face, as thin as they are and never
 * thinner than a pixel, fading out from afar; no relief (a relief this fine shimmers). Needs c (shader.ts).
 */
export const SATIN_GLSL = `float kst=FL(step(abs(L-(${SATIN})),.004));
if(kst>0.){float sa=C.y-C.x,al=(C.x-C.w)*${(1 / SATIN_ALONG).toFixed(4)},fs=max(fwidth(sa),1e-7);
float b1=n3(vec3(sa*2200.,al*5.,3.)),b2=n3(vec3(sa*700.,al*2.,7.)),g1=1.-smoothstep(.3,1.,fs*2200.),g2=1.-smoothstep(.3,1.,fs*700.);
float lq=abs(fract(sa*140.)-.5)/140.,lm=(1.-smoothstep(0.,max(.0004,1.5*fs),lq))*(1.-smoothstep(.15,.5,fs*140.));
c=vec3(.97,.985,1.)*C.x*(.9+g1*.16*(b1-.5)+g2*.2*(b2-.5))*(1.-.12*lm);}`;

/**
 * The layer of the riser's hardwood: its colour worked per pixel from what its vertex holds
 * (woodPaint() in bow.ts): a tone in c.x, c.x plus where it lies across the riser (metres) in
 * c.y, c.x less WOOD_ALONG times how far along it in c.w; without this code, the plain tone.
 */
export const WOOD = -1.34;
export const WOOD_ALONG = 0.25;

/**
 * The riser's hardwood: plain walnut, its grain fine long lines along it (streaks stretched along,
 * each octave faded out once a pixel spans it), never blotches. Needs c (shader.ts).
 */
export const WOOD_GLSL = `float kwd=FL(step(abs(L-(${WOOD})),.004));
if(kwd>0.){float wx=C.y-C.x,wl=(C.x-C.w)*${(1 / WOOD_ALONG).toFixed(4)},fw=max(fwidth(wx),1e-7);
float s1=n3(vec3(wx*1500.,wl*2.,2.)),s2=n3(vec3(wx*450.,wl*.8,6.)),f1=1.-smoothstep(.3,1.,fw*1500.),f2=1.-smoothstep(.3,1.,fw*450.);
c=vec3(.4,.19,.085)*(.88+f1*.3*(s1-.5)+f2*.35*(s2-.5));}`;
