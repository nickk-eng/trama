-- Identidade streetwear: atualiza cores, frase e banners da loja.
-- Só altera o que ainda estiver no padrão antigo (preserva mudanças feitas no painel).
UPDATE settings
   SET value = jsonb_set(jsonb_set(jsonb_set(value, '{colors,primary}', '"#000000"'), '{colors,accent}', '"#FF4F00"'), '{colors,sale}', '"#FF4F00"'),
       updated_at = now()
 WHERE key = 'store' AND upper(value->'colors'->>'primary') = '#1F2A5C';

UPDATE settings
   SET value = jsonb_set(value, '{tagline}', '"Streetwear para o dia a dia"'), updated_at = now()
 WHERE key = 'store' AND value->>'tagline' = 'Roupas bem-feitas para o dia a dia';

UPDATE settings
   SET value = '[{"id":"b1","title":"Drop 01: moletom pesado","subtitle":"Moletom 400 g, capuz forrado e modelagem oversized. Edição com quantidade limitada.","ctaLabel":"Ver o drop","ctaUrl":"/categoria/lancamentos","imageUrl":"","motif":"hoodie"},{"id":"b2","title":"Temporada cargo","subtitle":"Ripstop, seis bolsos e perna larga. Calças e bermudas para o corre.","ctaLabel":"Ver calças","ctaUrl":"/categoria/calcas","imageUrl":"","motif":"cargo"},{"id":"b3","title":"Básico pesado","subtitle":"Camisetas oversized de malha 240 g que não ficam transparentes.","ctaLabel":"Ver camisetas","ctaUrl":"/categoria/camisetas","imageUrl":"","motif":"tshirt"}]'::jsonb, updated_at = now()
 WHERE key = 'banners' AND value->0->>'title' = 'Nova coleção de verão';
