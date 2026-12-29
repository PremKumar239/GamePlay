-- Recategorize products whose subcategory does not match the item type.
-- Safe to run more than once. Does not delete products or change schema.
-- Run in pgAdmin / psql against the GamePlay database.

begin;

-- Controllers that were stored under Consoles or Accessories.
update products
set subcategory = 'Controllers',
    category = 'Controllers'
where coalesce(group_name, '') in ('PlayStation', 'Xbox', 'Nintendo')
  and name ~* '(controller|dualsense|dualshock|joy-?con)'
  and name !~* '(silicone cover|silicone case|case for|charging grip|screen protector|glass protector)'
  and name !~* '(nintendo switch lite|nintendo switch.*oled|nintendo switch 2 —|\mconsole\M|vr headset|virtual reality headset)';

-- Console hardware.
update products
set subcategory = 'Consoles',
    category = 'Consoles'
where (
    (name ~* '\mconsole\M' and name !~* 'console edition')
    or name ~* 'ps5 slim digital'
    or name ~* '\mps5 pro\M'
    or name ~* 'playstation 5 pro'
    or name ~* 'nintendo switch lite'
    or name ~* 'nintendo switch.*oled'
    or name ~* 'nintendo switch 2 —'
    or name ~* 'vr headset'
    or name ~* 'virtual reality headset'
    or name ~* 'mixed reality headset'
    or name ~* 'playstation vr2'
  )
  and (
    name ~* '(nintendo switch lite|nintendo switch.*oled|nintendo switch 2 —|vr headset|virtual reality headset|mixed reality headset|playstation vr2)'
    or name !~* '(controller|dualsense|dualshock|joy-?con|camera|remote|carrying case|travel bag|faceplate|headset|cover|stand|game storage)'
  );

-- Games that were stored as Consoles or Accessories.
update products
set subcategory = 'Games',
    category = 'Games'
where coalesce(group_name, '') in ('PlayStation', 'Xbox', 'Nintendo')
  and (
    name ~* '[-–—][[:space:]]*playstations?[[:space:]]*[45]'
    or name ~* 'for nintendo switch'
    or name ~* '[-–—][[:space:]]*nintendo switch'
    or name ~* '\(original game\)'
  )
  and (name !~* '\mconsole\M' or name ~* 'console edition')
  and name !~* 'ps5 slim'
  and name !~* '\mps5 pro\M'
  and name !~* 'playstation 5 pro'
  and name !~* 'nintendo switch lite'
  and name !~* 'nintendo switch.*oled'
  and name !~* 'nintendo switch 2 —'
  and name !~* '(controller|dualsense|dualshock|joy-?con|camera|remote|headset|vr headset)';

-- Accessories that were stored as Games (covers, disc drives, cases).
update products
set subcategory = 'Accessories',
    category = 'Accessories'
where subcategory = 'Games'
  and name ~* '(console covers?|faceplates?|disc drive|storage case|crystal case|travel bag)'
  and name !~* '(undercover|rally)';

-- Games that were stored as Accessories, including titles ending in PS4/PS5.
update products
set subcategory = 'Games',
    category = 'Games'
where subcategory = 'Accessories'
  and coalesce(group_name, '') in ('PlayStation', 'Xbox', 'Nintendo')
  and name ~* '(playstation[[:space:]]*[45]|\mps[45]\M|nintendo switch|\mxbox\M)'
  and name !~* '(headset|earbuds|controller|dualsense|dualshock|stand|cover|faceplate|disc drive|hub|dock|ssd|bag|adapter|remote|camera|wheel|shifter|handbrake|charger|charging|case|sleeve|portal|mount|sd card|micro sd|simulator|chair)';

-- Anything still tagged Consoles that is not console hardware is an accessory.
update products
set subcategory = 'Accessories',
    category = case when category = 'Consoles' then 'Accessories' else category end
where subcategory = 'Consoles'
  and (name !~* '\mconsole\M' or name ~* 'console edition')
  and name !~* 'ps5 slim'
  and name !~* '\mps5 pro\M'
  and name !~* 'playstation 5 pro'
  and name !~* 'nintendo switch lite'
  and name !~* 'oled'
  and name !~* 'nintendo switch 2 —'
  and name !~* 'vr headset'
  and name !~* 'virtual reality headset'
  and name !~* 'mixed reality headset'
  and name !~* 'playstation vr2';

commit;
