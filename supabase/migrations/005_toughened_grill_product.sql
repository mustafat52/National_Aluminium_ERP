-- Adds the "Aluminium 2 track with grill, Y channel and toughened glass" product to a database that was seeded before it existed.
insert into public.products(id,data) values
('p-28','{"id": "p-28", "name": "Aluminium 2 track with grill, Y channel and toughened glass", "cat": "Windows", "series": "", "glass": "Toughened", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "alu-2t-g"}')
on conflict (id) do nothing;
