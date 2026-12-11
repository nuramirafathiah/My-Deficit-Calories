// Starter food database — Malaysian & international.
// ALL VALUES ARE ESTIMATES for a typical serving. Recipes, hawker portions and
// brands vary widely. Values were compiled from commonly published nutrition
// references for typical recipes and rounded; they are not lab-measured.
// You can override any value at logging time or add your own custom foods.
//
// Variant tuple: [key, label, kcal, protein g, carbs g, fat g, keywords[]]
// Portion multiplier m is relative to the standard serving (m = 1).
// Alias 'text|variantKey' selects a variant when that alias is matched.

const PS = {
  plate: [
    { k: 'small', l: 'Small plate', m: 0.75, u: ['small', 'kecil'] },
    { k: 'std', l: '1 regular plate', m: 1, u: ['plate', 'plates', 'serving', 'servings', 'portion', 'packet', 'bungkus', 'pinggan', 'regular', 'medium', 'set'] },
    { k: 'large', l: 'Large plate', m: 1.35, u: ['large', 'big', 'besar', 'double'] },
  ],
  bowl: [
    { k: 'small', l: 'Small bowl', m: 0.7, u: ['small', 'kecil'] },
    { k: 'std', l: '1 regular bowl', m: 1, u: ['bowl', 'bowls', 'mangkuk', 'serving', 'servings', 'portion', 'regular', 'medium', 'plate'] },
    { k: 'large', l: 'Large bowl', m: 1.4, u: ['large', 'big', 'besar'] },
  ],
  piece: [{ k: 'piece', l: '1 piece', m: 1, u: ['piece', 'pieces', 'pc', 'pcs', 'keping', 'biji', 'whole', 'serving', 'servings', 'roll', 'rolls'] }],
  stick: [{ k: 'stick', l: '1 stick', m: 1, u: ['stick', 'sticks', 'cucuk', 'skewer', 'skewers', 'piece', 'pieces', 'pcs'] }],
  slice: [{ k: 'slice', l: '1 slice', m: 1, u: ['slice', 'slices', 'piece', 'pieces', 'keping'] }],
  serving: [{ k: 'serving', l: '1 serving', m: 1, u: ['serving', 'servings', 'portion', 'plate', 'piece', 'set', 'order'] }],
  cup: [
    { k: 'small', l: 'Small cup (~200 ml)', m: 0.8, u: ['small', 'kecil'] },
    { k: 'cup', l: '1 cup / glass (~250 ml)', m: 1, u: ['cup', 'cups', 'glass', 'glasses', 'mug', 'mugs', 'gelas', 'cawan', 'serving', 'regular', 'medium'] },
    { k: 'large', l: 'Large / tall glass (~400 ml)', m: 1.6, u: ['large', 'big', 'tall', 'besar', 'jug', 'ikat tepi', 'bungkus'] },
  ],
  coffee: [
    { k: 'small', l: 'Small (~240 ml / 8 oz)', m: 0.7, u: ['small', 'short'] },
    { k: 'reg', l: 'Regular (~350 ml / 12 oz)', m: 1, u: ['cup', 'cups', 'glass', 'regular', 'medium', 'tall', 'serving'] },
    { k: 'large', l: 'Large (~470 ml / 16 oz)', m: 1.35, u: ['large', 'grande', 'big', 'venti'] },
  ],
  can: [{ k: 'can', l: '1 can (330 ml)', m: 1, u: ['can', 'cans', 'tin', 'bottle', 'bottles', 'glass', 'cup'] }],
  side: [
    { k: 'ladle', l: '1 ladle / side (~100 g)', m: 1, u: ['ladle', 'side', 'scoop', 'serving', 'senduk'] },
    { k: 'bowl', l: '1 small bowl (~200 g)', m: 2, u: ['bowl', 'bowls', 'mangkuk'] },
  ],
  spoon: [
    { k: 'tbsp', l: '1 tablespoon', m: 1, u: ['tbsp', 'tablespoon', 'tablespoons', 'spoon', 'spoons', 'sudu'] },
    { k: 'tsp', l: '1 teaspoon', m: 1 / 3, u: ['tsp', 'teaspoon', 'teaspoons'] },
  ],
  rice: [
    { k: 'cup', l: '1 cup cooked (~160 g)', m: 0.64, u: ['cup', 'cups', 'scoop', 'senduk', 'cawan'] },
    { k: 'bowl', l: '1 bowl (~200 g)', m: 0.8, u: ['bowl', 'bowls', 'mangkuk'] },
    { k: 'plate', l: '1 plate (~250 g)', m: 1, u: ['plate', 'plates', 'serving', 'portion', 'pinggan', 'regular'] },
    { k: 'large', l: 'Large plate (~350 g)', m: 1.4, u: ['large', 'big', 'besar'] },
  ],
  fruit: [
    { k: 'small', l: 'Small', m: 0.7, u: ['small'] },
    { k: 'medium', l: 'Medium', m: 1, u: ['medium', 'piece', 'pieces', 'whole', 'fruit', 'biji', 'regular', 'serving'] },
    { k: 'large', l: 'Large', m: 1.3, u: ['large', 'big'] },
  ],
  fruitcup: [
    { k: 'cup', l: '1 cup cut (~150 g)', m: 1, u: ['cup', 'cups', 'bowl', 'serving', 'portion', 'plate'] },
    { k: 'slice', l: '1 slice / wedge', m: 0.6, u: ['slice', 'slices', 'wedge', 'piece', 'pieces'] },
  ],
  handful: [{ k: 'handful', l: '1 handful (~30 g)', m: 1, u: ['handful', 'handfuls', 'serving', 'pack', 'packet'] }],
  scoop: [{ k: 'scoop', l: '1 scoop', m: 1, u: ['scoop', 'scoops', 'serving'] }],
  pot: [{ k: 'pot', l: '1 pot (~150 g)', m: 1, u: ['pot', 'cup', 'tub', 'serving', 'container'] }],
  egg: [{ k: 'egg', l: '1 egg', m: 1, u: ['egg', 'eggs', 'biji', 'piece', 'pieces', 'whole'] }],
  chicken: [
    { k: 'piece', l: '1 piece (~100 g)', m: 0.67, u: ['piece', 'pieces', 'pc', 'pcs', 'ketul', 'drumstick', 'thigh', 'wing'] },
    { k: 'std', l: '1 breast / serving (~150 g)', m: 1, u: ['serving', 'servings', 'breast', 'fillet', 'portion', 'plate'] },
  ],
  fish: [
    { k: 'small', l: 'Small fillet (~100 g)', m: 0.67, u: ['small', 'piece', 'pieces'] },
    { k: 'std', l: '1 fillet / serving (~150 g)', m: 1, u: ['serving', 'servings', 'fillet', 'portion', 'plate', 'regular'] },
    { k: 'large', l: 'Large (~200 g)', m: 1.33, u: ['large', 'big', 'whole'] },
  ],
};

function F(id, name, cat, aliases, variants, ps, g, unit = 'g') {
  return {
    id, name, cat,
    al: aliases,
    v: variants.map(([k, l, kcal, p, c, f, kw]) => ({ k, l, kcal, p, c, f, kw: kw || [] })),
    ps: typeof ps === 'string' ? PS[ps] : ps,
    g: g || null,
    unit,
    est: true,
  };
}

export const FOODS = [
  // ---------- Malaysian rice dishes ----------
  F('nasi_lemak', 'Nasi lemak', 'Malaysian', ['nasi lemak', 'nasi lemak bungkus', 'nasi lemak biasa|plain', 'nasi lemak with fried chicken|ayam', 'nasi lemak ayam goreng|ayam', 'nasi lemak ayam|ayam', 'nasi lemak rendang|rendang', 'nasi lemak sotong|sotong'], [
    ['plain', 'Plain (rice, sambal, egg, ikan bilis, peanuts)', 400, 10, 55, 16, ['plain', 'biasa', 'bungkus']],
    ['ayam', 'With fried chicken', 760, 33, 70, 38, ['fried chicken', 'ayam goreng', 'chicken', 'ayam']],
    ['rendang', 'With chicken/beef rendang', 660, 27, 62, 33, ['rendang']],
    ['sotong', 'With sambal sotong', 560, 22, 62, 24, ['sotong', 'squid']],
  ], 'plate', 250),
  F('nasi_ayam', 'Nasi ayam (chicken rice)', 'Malaysian', ['nasi ayam', 'chicken rice', 'hainanese chicken rice', 'roasted chicken rice|roasted', 'nasi ayam panggang|roasted', 'steamed chicken rice|steamed'], [
    ['roasted', 'Roasted chicken', 620, 30, 75, 20, ['roasted', 'roast', 'panggang']],
    ['steamed', 'Steamed chicken', 590, 28, 75, 18, ['steamed', 'rebus', 'kukus']],
    ['fried', 'Fried chicken', 700, 32, 76, 28, ['fried', 'goreng']],
  ], 'plate', 350),
  F('nasi_kerabu', 'Nasi kerabu', 'Malaysian', ['nasi kerabu'], [
    ['fish', 'With fish & kerisik', 550, 25, 75, 16, ['fish', 'ikan']],
    ['ayam', 'With fried/grilled chicken', 680, 32, 76, 26, ['chicken', 'ayam']],
  ], 'plate', 350),
  F('nasi_campur', 'Nasi campur (mixed rice)', 'Malaysian', ['nasi campur', 'mixed rice', 'economy rice', 'nasi kandar', 'chap fan'], [
    ['light', 'Rice + 1 vegetable + 1 lean protein', 600, 25, 78, 18, ['light', 'sayur']],
    ['medium', 'Rice + 3 dishes', 760, 30, 82, 32, ['medium', 'three', '3 dishes']],
    ['heavy', 'Rice + fried items / rich gravy', 920, 35, 88, 46, ['heavy', 'kuah', 'banjir', 'gravy']],
  ], 'plate', 400),
  F('nasi_goreng', 'Nasi goreng', 'Malaysian', ['nasi goreng', 'fried rice', 'nasi goreng kampung|kampung', 'nasi goreng ayam|ayam', 'nasi goreng pattaya|pattaya', 'chicken fried rice|ayam', 'nasi goreng cina|cina'], [
    ['kampung', 'Kampung (ikan bilis, kangkung)', 640, 20, 80, 26, ['kampung']],
    ['ayam', 'With chicken', 680, 25, 80, 27, ['ayam', 'chicken']],
    ['cina', 'Chinese-style with egg', 620, 18, 82, 24, ['cina', 'egg']],
    ['pattaya', 'Pattaya (omelette-wrapped)', 760, 28, 80, 35, ['pattaya']],
  ], 'plate', 350),
  F('nasi_briyani', 'Nasi briyani with chicken', 'Malaysian', ['nasi briyani', 'briyani', 'biryani', 'nasi beriani'], [
    ['ayam', 'With chicken', 800, 35, 95, 30, ['chicken', 'ayam']],
    ['kambing', 'With mutton', 880, 34, 95, 38, ['mutton', 'kambing']],
  ], 'plate', 400),
  F('nasi_dagang', 'Nasi dagang', 'Malaysian', ['nasi dagang'], [['std', 'With fish curry', 620, 22, 85, 20]], 'plate', 350),
  F('nasi_putih', 'White rice (cooked)', 'Basics', ['white rice', 'rice', 'nasi putih', 'nasi', 'steamed rice', 'plain rice'], [['std', 'Steamed white rice', 325, 6.5, 71, 0.6]], 'rice', 250),
  F('brown_rice', 'Brown rice (cooked)', 'Basics', ['brown rice', 'nasi perang'], [['std', 'Steamed brown rice', 280, 6, 58, 2.3]], 'rice', 250),
  F('bubur_ayam', 'Bubur ayam (chicken porridge)', 'Malaysian', ['bubur ayam', 'chicken porridge', 'bubur', 'porridge', 'congee'], [['std', 'Chicken porridge', 300, 15, 45, 6]], 'bowl', 400),
  F('ketupat', 'Ketupat / nasi impit', 'Malaysian', ['ketupat', 'nasi impit', 'lontong rice cake'], [['std', 'Rice cake piece', 50, 1, 11, 0.1]], 'piece', 40),
  F('lontong', 'Lontong', 'Malaysian', ['lontong'], [['std', 'With vegetable gravy', 450, 12, 55, 20]], 'bowl', 400),

  // ---------- Noodles ----------
  F('mee_goreng', 'Mee goreng', 'Malaysian', ['mee goreng', 'mee goreng mamak|mamak', 'fried noodles', 'fried yellow noodles'], [
    ['mamak', 'Mamak-style', 660, 20, 85, 26, ['mamak']],
    ['basah', 'Mee goreng basah (saucier)', 600, 18, 82, 22, ['basah']],
  ], 'plate', 350),
  F('mee_hoon_goreng', 'Mee hoon goreng', 'Malaysian', ['mee hoon goreng', 'bihun goreng', 'fried bee hoon', 'fried vermicelli'], [['std', 'Fried rice vermicelli', 520, 14, 80, 16]], 'plate', 300),
  F('maggi_goreng', 'Maggi goreng', 'Malaysian', ['maggi goreng'], [['std', 'Mamak-style', 560, 15, 70, 25]], 'plate', 300),
  F('instant_noodles', 'Instant noodles (soup)', 'Basics', ['instant noodles', 'maggi', 'maggi soup', 'maggi kari', 'ramen packet'], [['std', '1 packet with soup', 380, 8, 52, 15]], [{ k: 'pack', l: '1 packet', m: 1, u: ['packet', 'pack', 'bowl', 'serving', 'bungkus'] }], 80),
  F('kuey_teow_goreng', 'Kuey teow goreng (char kuey teow)', 'Malaysian', ['char kuey teow', 'char kway teow', 'kuey teow goreng', 'kway teow goreng', 'ckt', 'fried kuey teow', 'kuey teow|goreng', 'kway teow|goreng'], [
    ['goreng', 'Fried (char kuey teow)', 740, 23, 76, 38, ['goreng', 'fried', 'char']],
  ], 'plate', 350),
  F('kuey_teow_soup', 'Kuey teow soup', 'Malaysian', ['kuey teow soup', 'kuey teow sup', 'kway teow soup', 'koay teow th\'ng'], [['std', 'Flat rice noodle soup', 400, 20, 60, 8]], 'bowl', 500),
  F('kuey_teow_kungfu', 'Kuey teow kung fu / wat dan hor', 'Malaysian', ['kuey teow kung fu', 'kung fu kuey teow', 'wat dan hor', 'wat tan hor', 'kuey teow bandung'], [['std', 'In egg gravy', 640, 25, 80, 23]], 'plate', 400),
  F('laksa', 'Laksa', 'Malaysian', ['laksa', 'asam laksa|asam', 'penang laksa|asam', 'curry laksa|curry', 'laksa lemak|curry', 'curry mee|curry', 'kari mee|curry', 'laksa johor|johor', 'laksam|laksam'], [
    ['asam', 'Asam laksa (tamarind fish broth)', 440, 20, 70, 8, ['asam', 'penang']],
    ['curry', 'Curry laksa / curry mee (coconut)', 680, 25, 55, 40, ['curry', 'kari', 'lemak']],
    ['johor', 'Laksa Johor', 560, 24, 66, 22, ['johor']],
    ['laksam', 'Laksam', 480, 18, 66, 16, ['laksam']],
  ], 'bowl', 550),
  F('mee_rebus', 'Mee rebus', 'Malaysian', ['mee rebus'], [['std', 'Noodles in sweet potato gravy', 560, 18, 80, 18]], 'bowl', 500),
  F('mee_kari', 'Mee bandung', 'Malaysian', ['mee bandung'], [['std', 'Mee bandung Muar', 560, 25, 70, 20]], 'bowl', 500),
  F('soto_ayam', 'Soto ayam', 'Malaysian', ['soto ayam', 'soto', 'mee soto|mee', 'nasi soto|nasi'], [
    ['std', 'With rice cubes (nasi impit)', 380, 22, 48, 10],
    ['mee', 'With noodles', 420, 22, 55, 12, ['mee', 'noodles']],
    ['nasi', 'With rice', 450, 22, 60, 10, ['nasi', 'rice']],
  ], 'bowl', 500),
  F('wantan_mee', 'Wantan mee', 'Malaysian', ['wantan mee', 'wonton mee', 'wonton noodles', 'wan tan mee'], [
    ['dry', 'Dry with char siew / chicken', 410, 18, 56, 12, ['dry', 'kering']],
    ['soup', 'Soup', 350, 17, 52, 8, ['soup', 'sup']],
  ], 'bowl', 400),
  F('pan_mee', 'Pan mee', 'Malaysian', ['pan mee', 'mee hoon kueh'], [
    ['soup', 'Soup', 450, 20, 60, 14, ['soup']],
    ['chili', 'Chilli pan mee (dry)', 580, 22, 65, 25, ['chilli', 'chili', 'dry']],
  ], 'bowl', 450),
  F('mee_sup', 'Mee sup / mee hoon sup', 'Malaysian', ['mee sup', 'mee soup', 'mee hoon sup', 'bihun sup', 'noodle soup', 'chicken noodle soup'], [['std', 'Noodle soup with chicken', 380, 20, 55, 8]], 'bowl', 500),

  // ---------- Breads & mamak ----------
  F('roti_canai', 'Roti canai', 'Malaysian', ['roti canai', 'roti kosong', 'roti prata', 'prata', 'roti canai kosong'], [['std', 'Plain', 300, 6, 40, 13]], 'piece', 95),
  F('roti_telur', 'Roti telur', 'Malaysian', ['roti telur', 'egg roti', 'roti canai telur'], [
    ['std', 'With egg', 400, 12, 41, 21],
    ['bawang', 'Telur bawang (egg & onion)', 420, 12, 44, 21, ['bawang', 'onion']],
  ], 'piece', 130),
  F('roti_tisu', 'Roti tisu', 'Malaysian', ['roti tisu', 'roti tissue'], [['std', 'With condensed milk & sugar', 450, 7, 60, 20]], 'piece', 110),
  F('chapati', 'Chapati', 'Malaysian', ['chapati', 'capati', 'chapatti', 'roti chapati'], [['std', 'Plain', 180, 5, 30, 4]], 'piece', 60),
  F('thosai', 'Thosai', 'Malaysian', ['thosai', 'tosai', 'dosa', 'thosai masala|masala'], [
    ['std', 'Plain', 170, 4, 30, 4],
    ['masala', 'Masala (potato filling)', 330, 7, 50, 11, ['masala']],
  ], 'piece', 100),
  F('murtabak', 'Murtabak', 'Malaysian', ['murtabak', 'martabak'], [
    ['ayam', 'Chicken', 850, 40, 80, 40, ['ayam', 'chicken']],
    ['daging', 'Beef / mutton', 920, 42, 80, 47, ['daging', 'beef', 'kambing', 'mutton']],
  ], [{ k: 'half', l: 'Half portion', m: 0.5, u: ['half', 'small'] }, { k: 'std', l: '1 portion (whole)', m: 1, u: ['serving', 'portion', 'piece', 'plate', 'set'] }], 350),
  F('roti_bakar', 'Roti bakar kaya butter', 'Malaysian', ['roti bakar', 'kaya toast', 'roti kaya', 'kaya butter toast'], [['std', '2 slices with kaya & butter', 330, 6, 40, 16]], [{ k: 'std', l: '1 set (2 slices)', m: 1, u: ['set', 'serving', 'portion', 'plate'] }, { k: 'slice', l: '1 slice', m: 0.5, u: ['slice', 'slices', 'piece', 'pieces', 'keping'] }], 90),
  F('bread_white', 'Bread (white)', 'Basics', ['white bread', 'bread', 'roti', 'toast', 'gardenia'], [['std', '1 slice', 70, 2.5, 13, 1]], 'slice', 28),
  F('bread_wholemeal', 'Bread (wholemeal)', 'Basics', ['wholemeal bread', 'whole wheat bread', 'wholegrain bread', 'brown bread'], [['std', '1 slice', 70, 3.5, 12, 1]], 'slice', 30),

  // ---------- Sides, curries, mains ----------
  F('dhal', 'Dhal curry', 'Malaysian', ['dhal', 'dal', 'kuah dal', 'dhal curry', 'lentil curry'], [['std', 'Lentil curry', 120, 6, 15, 4]], 'side', 100),
  F('kari_ayam', 'Kari ayam (chicken curry)', 'Malaysian', ['chicken curry', 'kari ayam', 'curry chicken', 'gulai ayam'], [['std', '1 piece with gravy', 280, 20, 6, 20]], [{ k: 'piece', l: '1 piece with gravy', m: 1, u: ['piece', 'pieces', 'ketul', 'serving'] }, { k: 'bowl', l: '1 bowl', m: 2, u: ['bowl', 'bowls'] }], 150),
  F('rendang', 'Rendang', 'Malaysian', ['rendang', 'beef rendang|daging', 'rendang daging|daging', 'chicken rendang|ayam', 'rendang ayam|ayam'], [
    ['daging', 'Beef', 290, 22, 6, 20, ['beef', 'daging']],
    ['ayam', 'Chicken', 250, 20, 6, 16, ['chicken', 'ayam']],
  ], [{ k: 'std', l: '1 serving (~100 g)', m: 1, u: ['serving', 'portion', 'piece', 'pieces', 'ketul', 'plate'] }, { k: 'small', l: 'Small serving (~60 g)', m: 0.6, u: ['small'] }], 100),
  F('ayam_penyet', 'Ayam penyet', 'Malaysian', ['ayam penyet', 'ayam penyek', 'smashed fried chicken'], [
    ['rice', 'With rice, sambal & sides', 850, 40, 80, 40, ['rice', 'nasi', 'set']],
    ['norice', 'Chicken only with sambal', 520, 35, 10, 38, ['no rice', 'only', 'tanpa nasi']],
  ], 'serving', 450),
  F('satay', 'Satay', 'Malaysian', ['satay', 'satay ayam|ayam', 'chicken satay|ayam', 'satay daging|daging', 'beef satay|daging', 'sate'], [
    ['ayam', 'Chicken (without sauce)', 40, 4, 1.5, 2, ['ayam', 'chicken']],
    ['daging', 'Beef (without sauce)', 45, 4.5, 1.5, 2.4, ['daging', 'beef']],
  ], 'stick', 20),
  F('kuah_kacang', 'Satay peanut sauce', 'Malaysian', ['peanut sauce', 'kuah kacang', 'satay sauce'], [['std', '2 tablespoons', 90, 3, 6, 6]], [{ k: 'std', l: '2 tablespoons', m: 1, u: ['serving', 'tbsp', 'portion', 'side'] }, { k: 'bowl', l: 'Small bowl', m: 2.5, u: ['bowl'] }], 35),
  F('sup_ayam', 'Sup ayam (chicken soup)', 'Malaysian', ['sup ayam', 'chicken soup', 'soup ayam', 'clear chicken soup'], [['std', 'Clear chicken soup with vegetables', 180, 18, 8, 8]], 'bowl', 350),
  F('sup_tulang', 'Sup tulang / sup kambing', 'Malaysian', ['sup tulang', 'sup kambing', 'mutton soup', 'sup daging', 'beef soup'], [['std', 'Bone/mutton soup', 300, 22, 10, 19]], 'bowl', 350),
  F('tom_yam', 'Tom yam', 'Malaysian', ['tom yam', 'tomyam', 'tom yum', 'tom yam seafood|clear', 'tom yam campur|clear', 'tom yam ayam|clear', 'tom yam kosong|clear'], [
    ['clear', 'Clear (seafood/chicken)', 150, 18, 8, 5, ['clear', 'seafood', 'campur', 'ayam', 'red']],
    ['creamy', 'Creamy (with milk/coconut)', 280, 18, 10, 18, ['creamy', 'milk', 'santan', 'putih']],
  ], 'bowl', 400),
  F('tom_yam_rice', 'Nasi / mee tom yam', 'Malaysian', ['nasi tom yam|nasi', 'tom yam with rice|nasi', 'mee tom yam|mee', 'tom yam noodles|mee', 'bihun tom yam|mee'], [
    ['nasi', 'With rice', 480, 22, 75, 8, ['rice', 'nasi']],
    ['mee', 'With noodles', 450, 20, 65, 10, ['mee', 'noodles', 'bihun']],
  ], 'bowl', 600),
  F('ikan_bakar', 'Ikan bakar (grilled fish)', 'Malaysian', ['ikan bakar', 'grilled fish malay', 'ikan panggang', 'ikan pari bakar'], [['std', 'With sambal', 230, 35, 3, 8]], 'fish', 150),
  F('ikan_goreng', 'Ikan goreng (fried fish)', 'Malaysian', ['ikan goreng', 'fried fish', 'ikan kembung goreng', 'ikan goreng kunyit'], [['std', 'Fried with turmeric', 300, 32, 5, 17]], 'fish', 150),
  F('sambal', 'Sambal', 'Malaysian', ['sambal', 'sambal belacan', 'chilli paste'], [['std', '1 tablespoon', 50, 0.5, 4, 3.5]], 'spoon', 20),
  F('egg_fried', 'Egg (fried)', 'Basics', ['fried egg', 'telur mata', 'telur goreng', 'sunny side up', 'telur mata kerbau'], [['std', '1 fried egg', 90, 6, 0.4, 7]], 'egg', 50),
  F('egg_boiled', 'Egg (boiled)', 'Basics', ['boiled egg', 'telur rebus', 'hard boiled egg', 'egg', 'eggs', 'half boiled egg', 'telur separuh masak'], [['std', '1 boiled egg', 75, 6, 0.6, 5]], 'egg', 50),
  F('egg_omelette', 'Omelette / telur dadar', 'Basics', ['omelette', 'omelet', 'telur dadar', 'scrambled egg', 'scrambled eggs'], [['std', 'Per egg used (with a little oil)', 120, 6.5, 0.8, 10]], 'egg', 60),
  F('sayur_goreng', 'Stir-fried vegetables', 'Malaysian', ['stir fried vegetables', 'sayur goreng', 'sayur campur', 'stir-fried vegetables', 'kangkung belacan|kangkung', 'kangkung goreng|kangkung', 'sayur', 'vegetables', 'kailan', 'sawi', 'taugeh'], [
    ['std', 'Mixed vegetables, stir-fried', 100, 3, 8, 6],
    ['kangkung', 'Kangkung belacan', 120, 3, 7, 9, ['kangkung', 'belacan']],
  ], [{ k: 'std', l: '1 side serving (~100 g)', m: 1, u: ['serving', 'side', 'portion', 'plate', 'scoop', 'senduk'] }, { k: 'bowl', l: '1 bowl', m: 1.8, u: ['bowl'] }], 100),
  F('tauhu_goreng', 'Tauhu goreng (fried tofu)', 'Malaysian', ['tauhu goreng', 'fried tofu', 'tahu goreng', 'tauhu sumbat'], [['std', '1 piece with peanut sauce', 180, 9, 9, 12]], 'piece', 90),
  F('keropok_lekor', 'Keropok lekor', 'Malaysian', ['keropok lekor', 'lekor'], [['std', '1 piece (fried)', 70, 3, 9, 2.5]], 'piece', 25),
  F('popiah', 'Popiah', 'Malaysian', ['popiah', 'popiah basah', 'popiah goreng|goreng', 'spring roll|goreng'], [
    ['basah', 'Fresh (basah)', 180, 5, 28, 5, ['basah', 'fresh']],
    ['goreng', 'Fried', 150, 3, 15, 9, ['goreng', 'fried']],
  ], 'piece', 80),
  F('cendol', 'Cendol', 'Malaysian', ['cendol', 'chendol'], [['std', 'With gula melaka & santan', 350, 3, 60, 12]], 'bowl', 300),
  F('ais_kacang', 'Ais kacang (ABC)', 'Malaysian', ['ais kacang', 'abc', 'air batu campur', 'ice kacang'], [['std', 'Shaved ice dessert', 300, 3, 62, 5]], 'bowl', 350),
  F('rojak', 'Rojak', 'Malaysian', ['rojak', 'rojak buah|buah', 'pasembur|mamak', 'rojak mamak|mamak'], [
    ['buah', 'Fruit rojak', 240, 4, 42, 7, ['buah', 'fruit']],
    ['mamak', 'Rojak mamak / pasembur', 520, 15, 55, 27, ['mamak', 'pasembur']],
  ], 'plate', 250),

  // ---------- Kuih-muih & snacks ----------
  F('kuih', 'Kuih (generic)', 'Malaysian', ['kuih', 'kuih muih', 'kuih-muih', 'kueh', 'malay cake'], [['std', 'Typical piece of kuih', 130, 2, 22, 4]], 'piece', 50),
  F('kuih_lapis', 'Kuih lapis', 'Malaysian', ['kuih lapis', 'kueh lapis', 'layer cake kuih'], [['std', '1 piece', 110, 1, 20, 3]], 'piece', 45),
  F('seri_muka', 'Kuih seri muka', 'Malaysian', ['seri muka', 'kuih seri muka'], [['std', '1 piece', 150, 2, 26, 4.5]], 'piece', 55),
  F('onde_onde', 'Onde-onde', 'Malaysian', ['onde onde', 'onde-onde', 'buah melaka'], [['std', '1 piece', 40, 0.5, 8, 0.8]], 'piece', 15),
  F('karipap', 'Karipap (curry puff)', 'Malaysian', ['karipap', 'curry puff', 'epok epok'], [['std', '1 piece', 130, 3, 14, 7]], 'piece', 45),
  F('kuih_koci', 'Kuih koci', 'Malaysian', ['kuih koci', 'koci'], [['std', '1 piece', 130, 2, 24, 3]], 'piece', 50),
  F('pulut_inti', 'Pulut inti / pulut panggang', 'Malaysian', ['pulut inti', 'pulut panggang', 'pulut'], [['std', '1 piece', 160, 3, 28, 4]], 'piece', 60),
  F('cucur', 'Cucur (fritter)', 'Malaysian', ['cucur', 'cucur udang', 'jemput jemput', 'cekodok'], [['std', '1 piece', 110, 2, 13, 5.5]], 'piece', 40),
  F('pisang_goreng', 'Pisang goreng', 'Malaysian', ['pisang goreng', 'banana fritter', 'goreng pisang'], [['std', '1 piece', 110, 1, 16, 5]], 'piece', 50),
  F('apam_balik', 'Apam balik', 'Malaysian', ['apam balik', 'martabak manis', 'peanut pancake'], [['std', '1 slice', 200, 4, 30, 7]], 'slice', 70),
  F('donut', 'Donut', 'Snacks', ['donut', 'doughnut', 'kuih keria|keria', 'keria'], [
    ['std', 'Sugared / glazed donut', 250, 4, 30, 13],
    ['keria', 'Kuih keria (sweet potato)', 150, 1.5, 26, 4.5, ['keria']],
  ], 'piece', 60),
  F('nuts', 'Nuts (mixed)', 'Snacks', ['nuts', 'mixed nuts', 'almonds', 'cashews', 'peanuts', 'kacang'], [['std', 'Unsalted, ~30 g', 175, 6, 6, 15]], 'handful', 30),
  F('chocolate', 'Chocolate', 'Snacks', ['chocolate', 'chocolate bar', 'coklat', 'kitkat', 'cadbury'], [['std', 'Milk chocolate bar (~45 g)', 240, 3.5, 26, 13]], [{ k: 'bar', l: '1 bar (~45 g)', m: 1, u: ['bar', 'bars', 'serving', 'pack'] }, { k: 'sq', l: '2 squares (~10 g)', m: 0.22, u: ['square', 'squares', 'piece', 'pieces'] }], 45),
  F('biscuits', 'Biscuits / crackers', 'Snacks', ['biscuits', 'biscuit', 'cream crackers', 'crackers', 'marie biscuits', 'cookies', 'cookie'], [
    ['crackers', 'Cream crackers (2 pieces)', 80, 2, 13, 2.5, ['cracker', 'crackers', 'cream']],
    ['cookie', 'Sweet cookie (2 pieces)', 140, 2, 18, 7, ['cookie', 'cookies', 'sweet']],
  ], [{ k: 'two', l: '2 pieces', m: 1, u: ['serving', 'pack', 'packet'] }, { k: 'one', l: '1 piece', m: 0.5, u: ['piece', 'pieces', 'keping'] }], 20),
  F('cake', 'Cake (slice)', 'Snacks', ['cake', 'kek', 'chocolate cake', 'cheesecake', 'butter cake', 'kek lapis', 'brownie'], [['std', 'Typical slice', 350, 5, 45, 17]], 'slice', 90),
  F('ice_cream', 'Ice cream', 'Snacks', ['ice cream', 'aiskrim', 'ais krim', 'gelato'], [['std', '1 scoop', 140, 2.5, 17, 7]], 'scoop', 65),
  F('fries', 'French fries', 'International', ['fries', 'french fries', 'chips', 'kentang goreng'], [['std', 'Medium serving', 360, 4, 45, 17]], [{ k: 'small', l: 'Small', m: 0.65, u: ['small'] }, { k: 'std', l: 'Medium', m: 1, u: ['medium', 'serving', 'regular', 'portion'] }, { k: 'large', l: 'Large', m: 1.4, u: ['large', 'big'] }], 115),
  F('crisps', 'Potato crisps', 'Snacks', ['crisps', 'potato chips', 'mister potato', 'kerepek', 'keropok'], [['std', 'Small pack (~30 g)', 160, 2, 15, 10]], [{ k: 'pack', l: 'Small pack (~30 g)', m: 1, u: ['pack', 'packet', 'serving', 'bag'] }, { k: 'handful', l: 'Handful (~15 g)', m: 0.5, u: ['handful'] }], 30),

  // ---------- Drinks ----------
  F('teh_tarik', 'Teh tarik', 'Drinks', ['teh tarik', 'teh susu', 'teh', 'milk tea', 'teh tarik kurang manis|kurang', 'teh ais|ais', 'iced milk tea|ais', 'teh peng|ais'], [
    ['std', 'Regular (condensed milk)', 190, 4, 32, 5, ['tarik']],
    ['kurang', 'Kurang manis (less sweet)', 130, 3, 21, 3.5, ['kurang manis', 'kurang', 'less sweet', 'less sugar']],
    ['ais', 'Teh ais (iced)', 190, 4, 32, 5, ['ais', 'iced', 'ice', 'peng', 'sejuk']],
  ], 'cup', 250, 'ml'),
  F('teh_o', 'Teh O', 'Drinks', ['teh o', 'teh-o', 'black tea', 'teh o ais|manis', 'teh o kosong|kosong', 'teh o ais limau|limau', 'tea', 'green tea|kosong', 'plain tea|kosong'], [
    ['manis', 'With sugar', 80, 0, 20, 0, ['manis', 'sugar', 'ais']],
    ['kosong', 'No sugar (kosong)', 2, 0, 0.5, 0, ['kosong', 'no sugar', 'plain', 'unsweetened']],
    ['limau', 'Teh O ais limau', 90, 0, 23, 0, ['limau', 'lime', 'lemon']],
  ], 'cup', 250, 'ml'),
  F('milo', 'Milo', 'Drinks', ['milo', 'milo panas|panas', 'milo ais|ais', 'iced milo|ais', 'milo dinosaur|dinosaur', 'milo kurang manis|kurang', 'milo kosong|kosong'], [
    ['panas', 'Hot (with condensed milk)', 200, 5, 34, 5, ['panas', 'hot']],
    ['ais', 'Iced (milo ais)', 230, 5, 40, 5.5, ['ais', 'iced', 'ice', 'peng']],
    ['kurang', 'Kurang manis', 150, 4.5, 24, 4, ['kurang', 'less sweet']],
    ['kosong', 'Milo powder with water, no sugar', 100, 3, 17, 2, ['kosong', 'no sugar', 'water']],
    ['dinosaur', 'Milo dinosaur (extra powder)', 320, 7, 55, 8, ['dinosaur', 'godzilla']],
  ], 'cup', 250, 'ml'),
  F('kopi', 'Kopi (with milk)', 'Drinks', ['kopi', 'kopi susu', 'white coffee', 'kopi ais|ais', 'kopi peng|ais', 'iced coffee|ais', 'kopi c|c', 'nescafe|std', 'nescafe ais|ais', 'kopi tarik', 'coffee'], [
    ['std', 'With condensed milk', 180, 3, 30, 5, ['susu', 'tarik']],
    ['ais', 'Iced with condensed milk', 190, 3, 32, 5, ['ais', 'iced', 'peng']],
    ['c', 'Kopi C (evaporated milk + sugar)', 110, 2, 18, 3, [' c ', 'kopi c']],
    ['kurang', 'Kurang manis', 120, 2.5, 19, 3.5, ['kurang', 'less sweet']],
  ], 'cup', 250, 'ml'),
  F('kopi_o', 'Kopi O', 'Drinks', ['kopi o', 'kopi-o', 'black coffee', 'kopi o kosong|kosong', 'kopi o ais|manis', 'americano|kosong', 'long black|kosong', 'espresso|kosong'], [
    ['manis', 'With sugar', 70, 0.3, 17, 0, ['manis', 'sugar', 'ais']],
    ['kosong', 'No sugar (kosong) / americano', 5, 0.3, 0.5, 0, ['kosong', 'no sugar', 'americano', 'black', 'espresso', 'unsweetened']],
    ['kurang', 'Kurang manis', 40, 0.3, 10, 0, ['kurang', 'less sweet']],
  ], 'cup', 250, 'ml'),
  F('latte', 'Latte', 'Drinks', ['latte', 'iced latte|iced', 'hot latte|hot', 'cafe latte|hot', 'oat latte|oat', 'oat milk latte|oat', 'flat white|flatwhite', 'cappuccino|cappuccino', 'mocha|mocha', 'caramel latte|syrup', 'vanilla latte|syrup', 'spanish latte|spanish', 'matcha latte|matcha'], [
    ['iced', 'Iced latte, full-cream milk', 150, 8, 12, 8, ['iced', 'ice', 'ais', 'cold']],
    ['hot', 'Hot latte, full-cream milk', 190, 10, 15, 10, ['hot', 'panas']],
    ['lowfat', 'Latte, low-fat milk', 120, 10, 15, 3, ['low fat', 'lowfat', 'skim', 'skimmed', 'light']],
    ['oat', 'Latte, oat milk', 160, 3, 20, 7, ['oat']],
    ['syrup', 'Flavoured latte (with syrup)', 230, 8, 32, 8, ['syrup', 'caramel', 'vanilla', 'hazelnut']],
    ['spanish', 'Spanish latte (condensed milk)', 250, 8, 35, 9, ['spanish']],
    ['matcha', 'Matcha latte (sweetened)', 220, 8, 30, 7, ['matcha']],
    ['mocha', 'Mocha', 260, 9, 33, 10, ['mocha']],
    ['cappuccino', 'Cappuccino', 120, 6, 10, 6, ['cappuccino']],
    ['flatwhite', 'Flat white (smaller)', 110, 6, 9, 6, ['flat white']],
  ], 'coffee', 350, 'ml'),
  F('sirap', 'Air sirap', 'Drinks', ['air sirap', 'sirap', 'rose syrup', 'sirap ais', 'sirap bandung|bandung', 'bandung|bandung', 'air bandung|bandung', 'sirap limau|std'], [
    ['std', 'Rose syrup with water', 120, 0, 30, 0],
    ['bandung', 'Sirap bandung (with milk)', 200, 3, 38, 4, ['bandung', 'susu', 'milk']],
  ], 'cup', 250, 'ml'),
  F('limau', 'Limau ais / lime juice', 'Drinks', ['limau ais', 'air limau', 'lime juice', 'limau suam', 'lemon tea', 'ice lemon tea'], [['std', 'Sweetened', 100, 0, 25, 0]], 'cup', 250, 'ml'),
  F('juice', 'Fresh fruit juice', 'Drinks', ['juice', 'fresh juice', 'fruit juice', 'jus', 'orange juice|orange', 'jus oren|orange', 'watermelon juice|watermelon', 'jus tembikai|watermelon', 'apple juice|apple', 'jus epal|apple', 'carrot juice|carrot', 'jus lobak|carrot', 'mango juice|mango', 'jus mangga|mango', 'mixed fruit juice|mixed', 'starfruit juice|starfruit', 'guava juice|guava', 'pineapple juice|pineapple', 'sugarcane juice|sugarcane', 'air tebu|sugarcane'], [
    ['orange', 'Orange (no added sugar)', 115, 2, 27, 0.5, ['orange', 'oren']],
    ['watermelon', 'Watermelon', 80, 1.5, 19, 0.4, ['watermelon', 'tembikai']],
    ['apple', 'Apple', 115, 0.3, 28, 0.3, ['apple', 'epal']],
    ['carrot', 'Carrot (with milk & sugar, kedai style)', 150, 3, 28, 3, ['carrot', 'lobak']],
    ['mango', 'Mango (sweetened)', 150, 1, 37, 0.5, ['mango', 'mangga']],
    ['mixed', 'Mixed fruit', 120, 1, 29, 0.4, ['mixed', 'campur']],
    ['guava', 'Guava (sweetened)', 140, 0.5, 35, 0.2, ['guava', 'jambu']],
    ['pineapple', 'Pineapple', 130, 1, 32, 0.3, ['pineapple', 'nanas']],
    ['starfruit', 'Starfruit (sweetened)', 110, 0.5, 27, 0.2, ['starfruit', 'belimbing']],
    ['sugarcane', 'Sugarcane', 180, 0, 45, 0, ['sugarcane', 'tebu']],
  ], 'cup', 250, 'ml'),
  F('soft_drink', 'Soft drink', 'Drinks', ['soft drink', 'soda', 'coke', 'coca cola', 'pepsi', 'sprite', '7up', 'fanta', 'f&n', 'diet coke|diet', 'coke zero|diet', 'pepsi max|diet', '100 plus|isotonic', '100plus|isotonic', 'isotonic drink|isotonic'], [
    ['std', 'Regular (sugar-sweetened)', 140, 0, 35, 0],
    ['diet', 'Zero / diet', 1, 0, 0, 0, ['diet', 'zero', 'max']],
    ['isotonic', 'Isotonic (e.g. 100PLUS)', 85, 0, 21, 0, ['isotonic', '100']],
  ], 'can', 330, 'ml'),
  F('milk', 'Milk', 'Drinks', ['milk', 'susu', 'fresh milk', 'full cream milk|full', 'low fat milk|lowfat', 'skim milk|lowfat', 'soy milk|soy', 'soya milk|soy', 'air soya|soy', 'oat milk|oat', 'chocolate milk|choc'], [
    ['full', 'Full cream', 160, 8, 12, 9, ['full', 'whole']],
    ['lowfat', 'Low fat', 110, 8.5, 12, 3, ['low fat', 'skim', 'lowfat', 'light']],
    ['soy', 'Soya milk (sweetened)', 120, 6, 15, 4, ['soy', 'soya']],
    ['oat', 'Oat milk', 120, 2.5, 16, 5, ['oat']],
    ['choc', 'Chocolate milk', 200, 8, 30, 5, ['chocolate', 'choc']],
  ], 'cup', 250, 'ml'),
  F('coconut_water', 'Coconut water', 'Drinks', ['coconut water', 'air kelapa', 'kelapa muda', 'young coconut'], [['std', 'Plain', 50, 1, 11, 0.5]], 'cup', 250, 'ml'),
  F('bubble_tea', 'Bubble tea', 'Drinks', ['bubble tea', 'boba', 'pearl milk tea', 'brown sugar boba|brownsugar', 'tealive', 'chatime'], [
    ['std', 'Milk tea with pearls, regular sugar', 350, 3, 65, 8],
    ['less', 'Milk tea with pearls, 25–50% sugar', 260, 3, 45, 8, ['less', '25', '50', 'half sugar']],
    ['brownsugar', 'Brown sugar boba milk', 450, 6, 75, 12, ['brown sugar']],
  ], [{ k: 'reg', l: 'Regular (~500 ml)', m: 1, u: ['cup', 'regular', 'medium', 'serving', 'glass'] }, { k: 'large', l: 'Large (~700 ml)', m: 1.35, u: ['large', 'big'] }], 500, 'ml'),
  F('chocolate_drink', 'Hot chocolate', 'Drinks', ['hot chocolate', 'chocolate drink', 'cocoa'], [['std', 'Made with milk & sugar', 220, 8, 30, 8]], 'cup', 250, 'ml'),
  F('smoothie', 'Fruit smoothie', 'Drinks', ['smoothie', 'fruit smoothie', 'banana smoothie'], [['std', 'Fruit + yoghurt/milk', 220, 6, 42, 3]], 'cup', 350, 'ml'),

  // ---------- International ----------
  F('pasta', 'Pasta', 'International', ['pasta', 'spaghetti', 'penne', 'fettuccine', 'linguine', 'macaroni', 'spaghetti bolognese|bolognese', 'bolognese|bolognese', 'carbonara|carbonara', 'aglio olio|aglio', 'pasta aglio olio|aglio', 'marinara|tomato', 'arrabbiata|tomato', 'mac and cheese|mac', 'mac n cheese|mac', 'pesto pasta|pesto', 'lasagna|lasagna', 'lasagne|lasagna'], [
    ['bolognese', 'Bolognese (meat sauce)', 600, 28, 75, 20, ['bolognese', 'meat sauce', 'beef']],
    ['carbonara', 'Carbonara (creamy)', 750, 27, 75, 38, ['carbonara', 'cream', 'creamy', 'alfredo']],
    ['aglio', 'Aglio olio', 520, 15, 70, 20, ['aglio', 'olio', 'garlic']],
    ['tomato', 'Tomato / marinara sauce', 450, 14, 78, 9, ['tomato', 'marinara', 'arrabbiata']],
    ['pesto', 'Pesto', 620, 17, 72, 29, ['pesto']],
    ['mac', 'Mac and cheese', 650, 25, 65, 32, ['mac', 'cheese']],
    ['lasagna', 'Lasagna (1 portion)', 550, 30, 40, 30, ['lasagna', 'lasagne']],
  ], 'plate', 350),
  F('sandwich', 'Sandwich', 'International', ['sandwich', 'sandwiches', 'chicken sandwich|chicken', 'tuna sandwich|tuna', 'tuna mayo sandwich|tuna', 'egg sandwich|egg', 'egg mayo sandwich|egg', 'club sandwich|club', 'grilled cheese|cheese', 'cheese sandwich|cheese', 'subway|chicken', 'sub|chicken', 'wrap|wrap', 'chicken wrap|wrap', 'kebab|wrap'], [
    ['chicken', 'Chicken (wholemeal, light sauce)', 350, 22, 38, 11, ['chicken', 'ayam']],
    ['tuna', 'Tuna mayo', 400, 20, 36, 19, ['tuna']],
    ['egg', 'Egg mayo', 380, 14, 36, 20, ['egg', 'telur']],
    ['club', 'Club sandwich', 550, 30, 45, 27, ['club']],
    ['cheese', 'Grilled cheese', 420, 16, 34, 24, ['cheese', 'keju']],
    ['wrap', 'Chicken wrap / kebab', 480, 28, 45, 20, ['wrap', 'kebab', 'shawarma']],
  ], 'piece', 180),
  F('burger', 'Burger', 'International', ['burger', 'beef burger|beef', 'cheeseburger|beef', 'chicken burger|chicken', 'ramly burger|ramly', 'burger ramly|ramly', 'burger daging|ramly', 'burger ayam|chicken', 'zinger|chicken'], [
    ['beef', 'Beef burger', 500, 25, 40, 25, ['beef', 'daging', 'cheese']],
    ['chicken', 'Crispy chicken burger', 480, 22, 45, 23, ['chicken', 'ayam', 'zinger']],
    ['ramly', 'Ramly-style street burger (with egg)', 450, 17, 38, 25, ['ramly', 'special', 'telur']],
    ['grilled', 'Grilled chicken burger', 380, 28, 38, 12, ['grilled']],
  ], 'piece', 200),
  F('pizza', 'Pizza', 'International', ['pizza', 'pizza slice'], [
    ['std', 'Regular crust, 1 slice', 280, 12, 33, 11],
    ['thin', 'Thin crust, 1 slice', 200, 9, 22, 8, ['thin']],
  ], 'slice', 110),
  F('sushi', 'Sushi', 'International', ['sushi', 'nigiri|nigiri', 'salmon nigiri|nigiri', 'maki|maki', 'maki roll|maki', 'california roll|california', 'sashimi|sashimi', 'salmon sashimi|sashimi', 'inari|inari', 'temaki|temaki', 'hand roll|temaki'], [
    ['nigiri', 'Nigiri (1 piece)', 50, 3, 7, 1.2, ['nigiri']],
    ['maki', 'Maki roll (1 piece)', 35, 1.3, 7, 0.3, ['maki']],
    ['california', 'California roll (1 piece)', 45, 1.5, 7, 1.5, ['california']],
    ['sashimi', 'Sashimi (1 slice salmon)', 35, 4, 0, 2, ['sashimi']],
    ['inari', 'Inari (1 piece)', 70, 2, 11, 2, ['inari']],
    ['temaki', 'Hand roll / temaki (1 cone)', 180, 6, 28, 5, ['temaki', 'hand roll']],
  ], 'piece', 35),
  F('chicken', 'Chicken', 'International', ['chicken', 'ayam', 'grilled chicken|grilled', 'chicken breast|grilled', 'ayam bakar|grilled', 'ayam panggang|roasted', 'fried chicken|fried', 'ayam goreng|fried', 'roast chicken|roasted', 'steamed chicken|steamed', 'ayam rebus|steamed', 'chicken chop|chop'], [
    ['grilled', 'Grilled breast, skinless', 250, 46, 0, 6, ['grilled', 'bakar', 'breast', 'grill']],
    ['roasted', 'Roasted with skin', 330, 40, 0, 18, ['roast', 'roasted', 'panggang']],
    ['fried', 'Fried with skin & batter', 400, 35, 12, 23, ['fried', 'goreng', 'crispy', 'kfc']],
    ['steamed', 'Steamed / poached', 230, 44, 0, 5, ['steamed', 'rebus', 'poached', 'kukus', 'boiled']],
    ['chop', 'Chicken chop with sauce', 520, 38, 20, 32, ['chop']],
  ], 'chicken', 150),
  F('salmon', 'Salmon', 'International', ['salmon', 'grilled salmon|grilled', 'baked salmon|grilled', 'pan seared salmon|grilled', 'salmon steak|grilled', 'smoked salmon|smoked'], [
    ['grilled', 'Grilled / baked', 310, 34, 0, 19, ['grilled', 'baked', 'seared', 'grill']],
    ['smoked', 'Smoked (~60 g)', 70, 11, 0, 2.6, ['smoked']],
  ], 'fish', 150),
  F('white_fish', 'White fish', 'International', ['white fish', 'dory', 'cod', 'tilapia', 'seabass', 'siakap', 'grilled fish|grilled', 'steamed fish|steamed', 'ikan stim|steamed', 'fish fillet|grilled', 'fish|grilled', 'ikan|grilled'], [
    ['grilled', 'Grilled / baked', 170, 35, 0, 3, ['grilled', 'baked', 'bakar']],
    ['steamed', 'Steamed (with sauce)', 180, 34, 3, 3, ['steamed', 'stim', 'kukus']],
    ['fried', 'Battered & fried', 330, 28, 15, 18, ['fried', 'goreng', 'battered']],
  ], 'fish', 150),
  F('fish_chips', 'Fish and chips', 'International', ['fish and chips', 'fish n chips', 'fish & chips'], [['std', 'Battered fish with fries', 840, 35, 80, 42]], 'plate', 400),
  F('steak', 'Steak', 'International', ['steak', 'beef steak', 'sirloin', 'ribeye', 'tenderloin'], [['std', 'Grilled beef steak (~200 g)', 460, 50, 0, 28]], 'serving', 200),
  F('salad', 'Salad', 'International', ['salad', 'green salad|green', 'garden salad|green', 'side salad|green', 'caesar salad|caesar', 'chicken salad|chicken', 'grilled chicken salad|chicken', 'tuna salad|tuna', 'greek salad|greek', 'salad bowl|chicken', 'poke bowl|poke'], [
    ['green', 'Green salad, no dressing', 50, 2, 8, 1, ['green', 'garden', 'side', 'no dressing']],
    ['green_dressed', 'Green salad with dressing', 150, 2, 9, 12, ['dressing', 'vinaigrette']],
    ['caesar', 'Caesar salad', 400, 15, 18, 30, ['caesar']],
    ['chicken', 'Grilled chicken salad, light dressing', 350, 30, 15, 18, ['chicken', 'ayam']],
    ['tuna', 'Tuna salad', 320, 25, 12, 19, ['tuna']],
    ['greek', 'Greek salad', 280, 8, 12, 22, ['greek', 'feta']],
    ['poke', 'Poke bowl with rice', 550, 30, 70, 15, ['poke']],
  ], 'bowl', 300),
  F('soup_cream', 'Cream soup', 'International', ['mushroom soup', 'cream of mushroom', 'cream soup', 'pumpkin soup', 'corn soup', 'potato soup'], [['std', 'Creamy soup', 220, 5, 20, 13]], 'bowl', 300),
  F('oats', 'Oats', 'Basics', ['oats', 'oatmeal', 'porridge oats', 'overnight oats', 'quaker'], [
    ['water', 'Cooked with water (40 g dry)', 150, 5, 27, 3, ['water']],
    ['milk', 'Cooked with milk (40 g dry + 200 ml)', 270, 12, 37, 9, ['milk', 'susu', 'overnight']],
  ], [{ k: 'std', l: '1 bowl (40 g dry oats)', m: 1, u: ['bowl', 'serving', 'cup', 'portion'] }, { k: 'large', l: 'Large bowl (60 g dry)', m: 1.5, u: ['large', 'big'] }], 40),
  F('cereal', 'Breakfast cereal', 'Basics', ['cereal', 'cornflakes', 'muesli', 'granola', 'koko krunch', 'nestum'], [
    ['milk', 'With low-fat milk', 220, 8, 38, 4, ['milk']],
    ['granola', 'Granola with yoghurt', 330, 10, 45, 12, ['granola']],
  ], [{ k: 'std', l: '1 bowl', m: 1, u: ['bowl', 'serving', 'cup'] }], 40),
  F('yoghurt', 'Yoghurt', 'Basics', ['yoghurt', 'yogurt', 'greek yoghurt|greek', 'greek yogurt|greek', 'plain yoghurt|plain', 'fruit yoghurt|fruit', 'dadih|fruit'], [
    ['plain', 'Plain', 95, 5.5, 7, 5, ['plain', 'natural']],
    ['greek', 'Greek, low fat', 90, 15, 6, 0.6, ['greek']],
    ['fruit', 'Fruit / sweetened', 150, 5, 24, 3.5, ['fruit', 'strawberry', 'sweet', 'flavoured']],
  ], 'pot', 150),
  F('pancake', 'Pancakes', 'International', ['pancake', 'pancakes', 'waffle', 'waffles', 'lempeng'], [['std', '2 pancakes with syrup', 350, 8, 55, 10]], 'serving', 150),
  F('croissant', 'Croissant / pastry', 'International', ['croissant', 'pastry', 'danish', 'muffin|muffin', 'scone|scone', 'bun|bun', 'roti manis|bun', 'sausage roll|sausage'], [
    ['std', 'Butter croissant', 230, 5, 26, 12, ['croissant', 'butter']],
    ['muffin', 'Muffin', 400, 6, 55, 18, ['muffin']],
    ['scone', 'Scone', 260, 5, 38, 10, ['scone']],
    ['bun', 'Sweet bun', 280, 7, 48, 7, ['bun', 'manis']],
    ['sausage', 'Chicken sausage roll', 300, 9, 26, 18, ['sausage']],
  ], 'piece', 60),
  F('dim_sum', 'Dim sum (halal)', 'International', ['dim sum', 'dimsum', 'siew mai|siewmai', 'siu mai|siewmai', 'har gow|hargow', 'pau|pau', 'chicken pau|pau', 'pau ayam|pau', 'kaya pau|kaya', 'char siew pau|pau'], [
    ['siewmai', 'Siew mai (chicken/fish), 1 piece', 55, 3, 3, 3.5, ['siew mai', 'siu mai']],
    ['hargow', 'Har gow (prawn), 1 piece', 45, 2.5, 6, 1.2, ['har gow']],
    ['pau', 'Savoury pau, 1 piece', 180, 7, 28, 4.5, ['pau', 'bun', 'chicken', 'ayam']],
    ['kaya', 'Sweet pau (kaya/kacang), 1 piece', 170, 4, 32, 3, ['kaya', 'kacang', 'red bean', 'lotus']],
  ], 'piece', 40),
  F('fried_noodles_intl', 'Stir-fried noodles (pad thai / chow mein)', 'International', ['pad thai', 'chow mein', 'yakisoba', 'lo mein'], [['std', 'Restaurant plate', 650, 22, 85, 24]], 'plate', 350),
  F('ramen', 'Ramen / udon', 'International', ['ramen', 'udon', 'soba', 'pho'], [
    ['ramen', 'Chicken ramen', 550, 25, 70, 18, ['ramen']],
    ['udon', 'Udon in broth', 400, 15, 70, 5, ['udon', 'soba']],
    ['pho', 'Beef/chicken pho', 450, 28, 60, 9, ['pho']],
  ], 'bowl', 550),
  F('curry_rice_jp', 'Japanese curry rice', 'International', ['japanese curry', 'curry rice', 'katsu curry|katsu', 'chicken katsu|katsu'], [
    ['std', 'Curry with rice', 700, 20, 105, 22],
    ['katsu', 'Chicken katsu curry', 900, 35, 110, 33, ['katsu']],
  ], 'plate', 450),
  F('potato', 'Potato', 'Basics', ['potato', 'boiled potato', 'baked potato', 'mashed potato|mashed', 'kentang', 'sweet potato|sweet', 'ubi keledek|sweet'], [
    ['std', 'Boiled / baked, medium', 160, 4, 37, 0.2, ['boiled', 'baked']],
    ['mashed', 'Mashed with butter & milk (1 cup)', 240, 4, 35, 9, ['mashed']],
    ['sweet', 'Sweet potato, medium', 115, 2, 27, 0.1, ['sweet', 'keledek']],
  ], 'fruit', 170),
  F('tofu', 'Tofu / tempeh', 'Basics', ['tofu', 'tauhu', 'taukua', 'tempeh|tempeh', 'tempe|tempeh'], [
    ['tofu', 'Firm tofu (100 g, not fried)', 80, 9, 2, 4.5, ['tofu', 'tauhu']],
    ['tempeh', 'Tempeh (100 g)', 190, 19, 9, 11, ['tempeh', 'tempe']],
  ], [{ k: 'std', l: '100 g serving', m: 1, u: ['serving', 'piece', 'pieces', 'block', 'portion'] }], 100),
  F('vegetables_steamed', 'Vegetables (steamed / boiled)', 'Basics', ['steamed vegetables', 'boiled vegetables', 'broccoli', 'blanched vegetables', 'salad vegetables', 'cucumber', 'timun', 'ulam'], [['std', '1 cup', 45, 3, 8, 0.4]], [{ k: 'std', l: '1 cup (~100 g)', m: 1, u: ['cup', 'serving', 'bowl', 'portion', 'side', 'plate'] }], 100),
  F('protein_shake', 'Protein shake', 'Basics', ['protein shake', 'whey', 'protein powder'], [
    ['water', 'With water', 120, 24, 3, 1.5, ['water']],
    ['milk', 'With low-fat milk (250 ml)', 230, 32, 15, 4, ['milk']],
  ], 'scoop', 30),

  // ---------- Fruit ----------
  F('banana', 'Banana', 'Fruit', ['banana', 'pisang', 'pisang emas|small', 'pisang berangan'], [['std', 'Medium banana', 105, 1.3, 27, 0.4]], 'fruit', 118),
  F('apple', 'Apple', 'Fruit', ['apple', 'epal'], [['std', 'Medium apple', 95, 0.5, 25, 0.3]], 'fruit', 180),
  F('orange', 'Orange', 'Fruit', ['orange', 'oren', 'mandarin', 'limau mandarin'], [['std', 'Medium orange', 62, 1.2, 15, 0.2]], 'fruit', 130),
  F('papaya', 'Papaya', 'Fruit', ['papaya', 'betik'], [['std', '1 cup cubes', 60, 0.7, 15, 0.4]], 'fruitcup', 150),
  F('watermelon', 'Watermelon', 'Fruit', ['watermelon', 'tembikai'], [['std', '1 cup cubes', 46, 0.9, 11.5, 0.2]], 'fruitcup', 150),
  F('mango', 'Mango', 'Fruit', ['mango', 'mangga'], [['std', '1 cup slices', 100, 1.4, 25, 0.6]], 'fruitcup', 165),
  F('pineapple', 'Pineapple', 'Fruit', ['pineapple', 'nanas'], [['std', '1 cup chunks', 80, 0.9, 21, 0.2]], 'fruitcup', 165),
  F('dragon_fruit', 'Dragon fruit', 'Fruit', ['dragon fruit', 'buah naga', 'pitaya'], [['std', '1 cup cubes', 90, 2, 19, 0.6]], 'fruitcup', 150),
  F('guava', 'Guava', 'Fruit', ['guava', 'jambu batu'], [['std', 'Medium guava', 70, 2.6, 14, 1]], 'fruit', 140),
  F('grapes', 'Grapes', 'Fruit', ['grapes', 'anggur'], [['std', '1 cup', 100, 1, 27, 0.2]], 'fruitcup', 150),
  F('durian', 'Durian', 'Fruit', ['durian'], [['std', '1 seed of flesh (~40 g)', 60, 0.6, 11, 2]], [{ k: 'seed', l: '1 seed / pulp (~40 g)', m: 1, u: ['seed', 'seeds', 'ulas', 'piece', 'pieces', 'biji'] }, { k: 'cup', l: '1 cup (~240 g)', m: 6, u: ['cup', 'bowl', 'serving'] }], 40),
  F('rambutan', 'Rambutan / langsat / mangosteen', 'Fruit', ['rambutan', 'langsat', 'duku', 'mangosteen', 'manggis', 'longan', 'lychee', 'mata kucing'], [['std', '5 fruits', 70, 0.8, 17, 0.2]], [{ k: 'five', l: '5 fruits', m: 1, u: ['serving', 'handful', 'bowl'] }, { k: 'one', l: '1 fruit', m: 0.2, u: ['piece', 'pieces', 'biji', 'fruit'] }], 100),
  F('avocado', 'Avocado', 'Fruit', ['avocado', 'avocado toast|toast'], [
    ['std', 'Half avocado', 120, 1.5, 6, 11],
    ['toast', 'Avocado toast (1 slice)', 250, 6, 22, 15, ['toast']],
  ], [{ k: 'half', l: 'Half avocado / 1 serving', m: 1, u: ['half', 'serving', 'piece', 'slice'] }], 75),
  F('dates', 'Dates (kurma)', 'Fruit', ['dates', 'kurma', 'date'], [['std', '3 dates', 70, 0.6, 19, 0.1]], [{ k: 'three', l: '3 dates', m: 1, u: ['serving', 'handful'] }, { k: 'one', l: '1 date', m: 1 / 3, u: ['piece', 'pieces', 'biji'] }], 24),

  // ---------- Add-ons ----------
  F('condiments', 'Spreads & add-ons', 'Basics', ['butter|butter', 'margarine|butter', 'kaya|kaya', 'peanut butter|pb', 'mayonnaise|mayo', 'mayo|mayo', 'jam|jam', 'honey|honey', 'madu|honey', 'sugar|sugar', 'gula|sugar', 'condensed milk|condensed', 'susu pekat|condensed', 'olive oil|oil', 'cooking oil|oil', 'cheese slice|cheese', 'cheese|cheese', 'keju|cheese'], [
    ['butter', 'Butter / margarine (1 tsp)', 35, 0, 0, 4, ['butter', 'margarine']],
    ['kaya', 'Kaya (1 tbsp)', 60, 1, 10, 2, ['kaya']],
    ['pb', 'Peanut butter (1 tbsp)', 95, 3.5, 3.5, 8, ['peanut']],
    ['mayo', 'Mayonnaise (1 tbsp)', 95, 0, 0.2, 10, ['mayo']],
    ['jam', 'Jam (1 tbsp)', 55, 0, 14, 0, ['jam']],
    ['honey', 'Honey (1 tbsp)', 64, 0, 17, 0, ['honey', 'madu']],
    ['sugar', 'Sugar (1 tsp)', 16, 0, 4, 0, ['sugar', 'gula']],
    ['condensed', 'Condensed milk (1 tbsp)', 65, 1.6, 11, 1.7, ['condensed', 'pekat']],
    ['oil', 'Oil (1 tbsp)', 120, 0, 0, 14, ['oil', 'minyak']],
    ['cheese', 'Cheese slice', 60, 3.5, 1.5, 4.5, ['cheese', 'keju']],
  ], [{ k: 'std', l: '1 serving (as labelled)', m: 1, u: ['serving', 'tsp', 'tbsp', 'spoon', 'slice', 'teaspoon', 'tablespoon', 'piece'] }], 15),
];

export const MEALS = [
  { k: 'breakfast', l: 'Breakfast', icon: '☀︎' },
  { k: 'morning_snack', l: 'Morning snack', icon: '◦' },
  { k: 'lunch', l: 'Lunch', icon: '◐' },
  { k: 'afternoon_snack', l: 'Afternoon snack', icon: '◦' },
  { k: 'dinner', l: 'Dinner', icon: '☾' },
  { k: 'drinks', l: 'Drinks', icon: '◌' },
];

export const PORTION_SETS = PS;

/** Portions for an item, plus a custom-grams option when the serving weight is known. */
export function portionsFor(item) {
  const list = [...(item.ps || PS.serving)];
  if (item.g) list.push({ k: 'g', l: `Custom amount (${item.unit || 'g'})`, m: null, grams: true });
  return list;
}

/** Suggest a default meal slot from the KL clock time. */
export function suggestMeal(hhmm) {
  const h = Number(hhmm.split(':')[0]);
  if (h < 10) return 'breakfast';
  if (h < 12) return 'morning_snack';
  if (h < 15) return 'lunch';
  if (h < 18) return 'afternoon_snack';
  return 'dinner';
}
