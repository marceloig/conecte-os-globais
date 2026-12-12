-- Limpa nomes de artistas com sujeira do scraping (gerado por scripts/build-name-fixes.py).
-- 17 renomeados, 94 fundidos em artistas existentes, 2 criados, 1 apagados.
-- Dados públicos e somente leitura: sem mudança de schema, grants ou RLS.

-- ': Claudio Domingos' -> ['Claudio Domingos']
update public.nodes set name = 'Claudio Domingos' where id = 'ator__Claudio_Domingos';

-- ': Ellen Millet' -> ['Ellen Millet']
update public.nodes set name = 'Ellen Millet' where id = 'ator__Ellen_Millet';

-- ': Mariozinho Rocha' -> ['Mariozinho Rocha']
update public.nodes set name = 'Mariozinho Rocha' where id = 'ator__Mariozinho_Rocha';

-- 'Adriana Esteves\xa0– Inês Junqueira' -> ['Adriana Esteves'] (personagem: Inês Junqueira)
update public.edges set source_id = 'ator_Adriana_Esteves' where id = 'ator_Adriana_Esteves__Ins_Junqueira_acted_in_novela_Babilnia';
update public.edges set personagem = 'Inês Junqueira' where id = 'ator_Adriana_Esteves__Ins_Junqueira_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Adriana_Esteves__Ins_Junqueira';

-- 'Aline Fanju –\xa0Maristela' -> ['Aline Fanju'] (personagem: Maristela)
update public.edges set source_id = 'ator_Aline_Fanju' where id = 'ator_Aline_Fanju__Maristela_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Maristela' where id = 'ator_Aline_Fanju__Maristela_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Aline_Fanju__Maristela';

-- 'Ana Barroso (Josiane' -> ['Ana Barroso'] (personagem: Josiane)
update public.edges set source_id = 'ator_Ana_Barroso' where id = 'ator_Ana_Barroso_Josiane_acted_in_novela_A_Dona_do_Pedao';
update public.edges set personagem = 'Josiane, mulher de Aírton' where id = 'ator_Ana_Barroso_Josiane_acted_in_novela_A_Dona_do_Pedao';
delete from public.nodes where id = 'ator_Ana_Barroso_Josiane';

-- 'Ana Lucia Torre\xa0– Gertrude' -> ['Ana Lucia Torre'] (personagem: Gertrude)
update public.edges set source_id = 'ator_Ana_Lucia_Torre' where id = 'ator_Ana_Lucia_Torre__Gertrude_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Gertrude' where id = 'ator_Ana_Lucia_Torre__Gertrude_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Ana_Lucia_Torre__Gertrude';

-- 'Andrey e Natã Linhares' -> ['Andrey Linhares', 'Natan Linhares']
insert into public.edges (id, source_id, target_id, label, personagem) values ('ator_Andrey_Linhares_acted_in_novela_Desejos_de_Mulher', 'ator_Andrey_Linhares', 'novela_Desejos_de_Mulher', 'ACTED_IN', 'Rafinha');
update public.edges set source_id = 'ator_Natan_Linhares' where id = 'ator_Andrey_e_Nat_Linhares_acted_in_novela_Desejos_de_Mulher';
delete from public.nodes where id = 'ator_Andrey_e_Nat_Linhares';

-- 'Antonio Carlos (Mussunzinho)' -> ['Mussunzinho']
update public.edges set source_id = 'ator_Mussunzinho' where id = 'ator_Antonio_Carlos_Mussunzinho_acted_in_novela_Amrica';
delete from public.nodes where id = 'ator_Antonio_Carlos_Mussunzinho';

-- 'Antonio Grassi –Vitório Carlos' -> ['Antonio Grassi'] (personagem: Vitório Carlos)
update public.edges set source_id = 'ator_Antonio_Grassi' where id = 'ator_Antonio_Grassi_Vitrio_Carlos_acted_in_novela_Fora_de_um_Desejo';
update public.edges set personagem = 'Vitório Carlos' where id = 'ator_Antonio_Grassi_Vitrio_Carlos_acted_in_novela_Fora_de_um_Desejo';
delete from public.nodes where id = 'ator_Antonio_Grassi_Vitrio_Carlos';

-- 'Aracy Balabanian\xa0– Máslova' -> ['Aracy Balabanian'] (personagem: Máslova)
update public.edges set source_id = 'ator_Aracy_Balabanian' where id = 'ator_Aracy_Balabanian__Mslova_acted_in_novela_Cheias_de_Charme';
update public.edges set personagem = 'Máslova' where id = 'ator_Aracy_Balabanian__Mslova_acted_in_novela_Cheias_de_Charme';
delete from public.nodes where id = 'ator_Aracy_Balabanian__Mslova';

-- 'Ariela Massotti –\xa0 Raquel, Bipolar' -> ['Ariela Massotti'] (personagem: Raquel, Bipolar)
update public.edges set source_id = 'ator_Ariela_Massotti' where id = 'ator_Ariela_Massotti__Raquel_Bipolar_acted_in_novela_Malhao_2010';
update public.edges set personagem = 'Raquel, Bipolar' where id = 'ator_Ariela_Massotti__Raquel_Bipolar_acted_in_novela_Malhao_2010';
delete from public.nodes where id = 'ator_Ariela_Massotti__Raquel_Bipolar';

-- 'Arlete Salles\xa0– Consuelo Pimenta' -> ['Arlete Salles'] (personagem: Consuelo Pimenta)
update public.edges set source_id = 'ator_Arlete_Salles' where id = 'ator_Arlete_Salles__Consuelo_Pimenta_acted_in_novela_Babilnia';
update public.edges set personagem = 'Consuelo Pimenta' where id = 'ator_Arlete_Salles__Consuelo_Pimenta_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Arlete_Salles__Consuelo_Pimenta';

-- 'Ary Coslov\xa0– Arthur' -> ['Ary Coslov'] (personagem: Arthur)
update public.edges set source_id = 'ator_Ary_Coslov' where id = 'ator_Ary_Coslov__Arthur_acted_in_novela_Maria_Maria';
update public.edges set personagem = 'Arthur' where id = 'ator_Ary_Coslov__Arthur_acted_in_novela_Maria_Maria';
delete from public.nodes where id = 'ator_Ary_Coslov__Arthur';

-- 'Beto Simas –Júlio' -> ['Beto Simas'] (personagem: Júlio)
update public.edges set source_id = 'ator_Beto_Simas' where id = 'ator_Beto_Simas_Jlio_acted_in_novela_Malhao_1996';
update public.edges set personagem = 'Júlio' where id = 'ator_Beto_Simas_Jlio_acted_in_novela_Malhao_1996';
delete from public.nodes where id = 'ator_Beto_Simas_Jlio';

-- 'Betty Faria\xa0– Marion' -> ['Betty Faria'] (personagem: Marion)
update public.edges set source_id = 'ator_Betty_Faria' where id = 'ator_Betty_Faria__Marion_acted_in_novela_A_ltima_Valsa';
update public.edges set personagem = 'Marion' where id = 'ator_Betty_Faria__Marion_acted_in_novela_A_ltima_Valsa';
delete from public.nodes where id = 'ator_Betty_Faria__Marion';

-- 'Branca Sulamita –auxiliar de enfermagem' -> ['Branca Sulamita'] (personagem: auxiliar de enfermagem)
update public.edges set source_id = 'ator_Branca_Sulamita' where id = 'ator_Branca_Sulamita_auxiliar_de_enfermagem_acted_in_novela_Histria_de_Amor';
update public.edges set personagem = 'auxiliar de enfermagem' where id = 'ator_Branca_Sulamita_auxiliar_de_enfermagem_acted_in_novela_Histria_de_Amor';
delete from public.nodes where id = 'ator_Branca_Sulamita_auxiliar_de_enfermagem';

-- 'Bruno Gagliasso\xa0– Franz' -> ['Bruno Gagliasso'] (personagem: Franz)
update public.edges set source_id = 'ator_Bruno_Gagliasso' where id = 'ator_Bruno_Gagliasso__Franz_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Franz' where id = 'ator_Bruno_Gagliasso__Franz_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Bruno_Gagliasso__Franz';

-- 'Bruno Gagliasso\xa0– Murilo Loureiro' -> ['Bruno Gagliasso'] (personagem: Murilo Loureiro)
update public.edges set source_id = 'ator_Bruno_Gagliasso' where id = 'ator_Bruno_Gagliasso__Murilo_Loureiro_acted_in_novela_Babilnia';
update public.edges set personagem = 'Murilo Loureiro' where id = 'ator_Bruno_Gagliasso__Murilo_Loureiro_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Bruno_Gagliasso__Murilo_Loureiro';

-- 'Cacá Amaral –Timóteo' -> ['Cacá Amaral'] (personagem: Timóteo)
update public.edges set source_id = 'ator_Cac_Amaral' where id = 'ator_Cac_Amaral_Timteo_acted_in_novela_Pega_Pega';
update public.edges set personagem = 'Timóteo' where id = 'ator_Cac_Amaral_Timteo_acted_in_novela_Pega_Pega';
delete from public.nodes where id = 'ator_Cac_Amaral_Timteo';

-- 'Camila Pitanga\xa0– Regina Rocha' -> ['Camila Pitanga'] (personagem: Regina Rocha)
update public.edges set source_id = 'ator_Camila_Pitanga' where id = 'ator_Camila_Pitanga__Regina_Rocha_acted_in_novela_Babilnia';
update public.edges set personagem = 'Regina Rocha' where id = 'ator_Camila_Pitanga__Regina_Rocha_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Camila_Pitanga__Regina_Rocha';

-- 'Carla Salle –\xa0Leila' -> ['Carla Salle'] (personagem: Leila)
update public.edges set source_id = 'ator_Carla_Salle' where id = 'ator_Carla_Salle__Leila_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Leila' where id = 'ator_Carla_Salle__Leila_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Carla_Salle__Leila';

-- 'Carla Tausz — Dinorah, prostituta da boate de Quaresma' -> ['Carla Tausz'] (personagem: Dinorah, prostituta da boate de Quaresma)
update public.edges set source_id = 'ator_Carla_Tausz' where id = 'ator_Carla_Tausz__Dinorah_prostituta_da_boate_de_Quaresma_acted_in_novela_Deus_nos_Acuda';
update public.edges set personagem = 'Dinorah, prostituta da boate de Quaresma (Emiliano Queiroz)' where id = 'ator_Carla_Tausz__Dinorah_prostituta_da_boate_de_Quaresma_acted_in_novela_Deus_nos_Acuda';
delete from public.nodes where id = 'ator_Carla_Tausz__Dinorah_prostituta_da_boate_de_Quaresma';

-- 'Carolina Dieckmann\xa0– Iolanda' -> ['Carolina Dieckmann'] (personagem: Iolanda)
update public.edges set source_id = 'ator_Carolina_Dieckmann' where id = 'ator_Carolina_Dieckmann__Iolanda_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Iolanda' where id = 'ator_Carolina_Dieckmann__Iolanda_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Carolina_Dieckmann__Iolanda';

-- 'Christiane Torloni\xa0– Gina' -> ['Christiane Torloni'] (personagem: Gina)
update public.edges set source_id = 'ator_Christiane_Torloni' where id = 'ator_Christiane_Torloni__Gina_acted_in_novela_Gina';
update public.edges set personagem = 'Gina' where id = 'ator_Christiane_Torloni__Gina_acted_in_novela_Gina';
delete from public.nodes where id = 'ator_Christiane_Torloni__Gina';

-- 'Daniel Blanco –Gil' -> ['Daniel Blanco'] (personagem: Gil)
update public.nodes set name = 'Daniel Blanco' where id = 'ator_Daniel_Blanco_Gil';
update public.edges set personagem = 'Gil' where id = 'ator_Daniel_Blanco_Gil_acted_in_novela_Malhao_2012';

-- 'Daniel Blanco –\xa0Fabinho' -> ['Daniel Blanco'] (personagem: Fabinho)
update public.edges set source_id = 'ator_Daniel_Blanco_Gil' where id = 'ator_Daniel_Blanco__Fabinho_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Fabinho' where id = 'ator_Daniel_Blanco__Fabinho_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Daniel_Blanco__Fabinho';

-- 'Dhu Moraes\xa0– Valda' -> ['Dhu Moraes'] (personagem: Valda)
update public.edges set source_id = 'ator_Dhu_Moraes' where id = 'ator_Dhu_Moraes__Valda_acted_in_novela_Cheias_de_Charme';
update public.edges set personagem = 'Valda' where id = 'ator_Dhu_Moraes__Valda_acted_in_novela_Cheias_de_Charme';
delete from public.nodes where id = 'ator_Dhu_Moraes__Valda';

-- 'Diogo Vilela\xa0– Afonso' -> ['Diogo Vilela'] (personagem: Afonso)
update public.edges set source_id = 'ator_Diogo_Vilela' where id = 'ator_Diogo_Vilela__Afonso_acted_in_novela_Gina';
update public.edges set personagem = 'Afonso' where id = 'ator_Diogo_Vilela__Afonso_acted_in_novela_Gina';
delete from public.nodes where id = 'ator_Diogo_Vilela__Afonso';

-- 'Dorinha Duval\xa0– Ana Maria' -> ['Dorinha Duval'] (personagem: Ana Maria)
update public.edges set source_id = 'ator_Dorinha_Duval' where id = 'ator_Dorinha_Duval__Ana_Maria_acted_in_novela_Maria_Maria';
update public.edges set personagem = 'Ana Maria' where id = 'ator_Dorinha_Duval__Ana_Maria_acted_in_novela_Maria_Maria';
delete from public.nodes where id = 'ator_Dorinha_Duval__Ana_Maria';

-- 'Ema D’ Ávila' -> ['Ema D’Ávila']
update public.edges set source_id = 'ator_Ema_Dvila' where id = 'ator_Ema_D_vila_acted_in_novela_Marron_Glac';
delete from public.nodes where id = 'ator_Ema_D_vila';

-- 'Emiliano Queiroz\xa0– Fernando' -> ['Emiliano Queiroz'] (personagem: Fernando)
update public.edges set source_id = 'ator_Emiliano_Queiroz' where id = 'ator_Emiliano_Queiroz__Fernando_acted_in_novela_Gina';
update public.edges set personagem = 'Fernando' where id = 'ator_Emiliano_Queiroz__Fernando_acted_in_novela_Gina';
delete from public.nodes where id = 'ator_Emiliano_Queiroz__Fernando';

-- 'Emiliano Queiroz\xa0– Hoyot' -> ['Emiliano Queiroz'] (personagem: Hoyot)
update public.edges set source_id = 'ator_Emiliano_Queiroz' where id = 'ator_Emiliano_Queiroz__Hoyot_acted_in_novela_A_ltima_Valsa';
update public.edges set personagem = 'Hoyot' where id = 'ator_Emiliano_Queiroz__Hoyot_acted_in_novela_A_ltima_Valsa';
delete from public.nodes where id = 'ator_Emiliano_Queiroz__Hoyot';

-- 'Emiliano Queiroz\xa0– João Felipe de Souza' -> ['Emiliano Queiroz'] (personagem: João Felipe de Souza)
update public.edges set source_id = 'ator_Emiliano_Queiroz' where id = 'ator_Emiliano_Queiroz__Joo_Felipe_de_Souza_acted_in_novela_Maria_Maria';
update public.edges set personagem = 'João Felipe de Souza' where id = 'ator_Emiliano_Queiroz__Joo_Felipe_de_Souza_acted_in_novela_Maria_Maria';
delete from public.nodes where id = 'ator_Emiliano_Queiroz__Joo_Felipe_de_Souza';

-- 'Emiliano Queiroz\xa0– Pepe' -> ['Emiliano Queiroz'] (personagem: Pepe)
update public.edges set source_id = 'ator_Emiliano_Queiroz' where id = 'ator_Emiliano_Queiroz__Pepe_acted_in_novela_Anastcia_a_Mulher_sem_Destino';
update public.edges set personagem = 'Pepe' where id = 'ator_Emiliano_Queiroz__Pepe_acted_in_novela_Anastcia_a_Mulher_sem_Destino';
delete from public.nodes where id = 'ator_Emiliano_Queiroz__Pepe';

-- 'Fernanda Montenegro\xa0– Teresa Petrucceli' -> ['Fernanda Montenegro'] (personagem: Teresa Petrucceli)
update public.edges set source_id = 'ator_Fernanda_Montenegro' where id = 'ator_Fernanda_Montenegro__Teresa_Petrucceli_acted_in_novela_Babilnia';
update public.edges set personagem = 'Teresa Petrucceli' where id = 'ator_Fernanda_Montenegro__Teresa_Petrucceli_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Fernanda_Montenegro__Teresa_Petrucceli';

-- 'Flavia Bessone, Laura Rissin e Zé Dassilva' -> ['Flavia Bessone', 'Laura Rissin', 'Zé Dassilva']
update public.nodes set name = 'Flavia Bessone' where id = 'ator_Flavia_Bessone_Laura_Rissin_e_Z_Dassilva';
insert into public.nodes (id, label, name) values ('ator_Laura_Rissin', 'Ator', 'Laura Rissin');
insert into public.edges (id, source_id, target_id, label, personagem) values ('ator_Laura_Rissin_acted_in_novela_Malhao_ID', 'ator_Laura_Rissin', 'novela_Malhao_ID', 'ACTED_IN', null);
insert into public.nodes (id, label, name) values ('ator_Ze_Dassilva', 'Ator', 'Zé Dassilva');
insert into public.edges (id, source_id, target_id, label, personagem) values ('ator_Ze_Dassilva_acted_in_novela_Malhao_ID', 'ator_Ze_Dassilva', 'novela_Malhao_ID', 'ACTED_IN', null);

-- 'Francisco Serrano– Gustavo' -> ['Francisco Serrano'] (personagem: Gustavo)
update public.edges set source_id = 'ator_Francisco_Serrano' where id = 'ator_Francisco_Serrano_Gustavo_acted_in_novela_O_Homem_que_Deve_Morrer';
update public.edges set personagem = 'Gustavo' where id = 'ator_Francisco_Serrano_Gustavo_acted_in_novela_O_Homem_que_Deve_Morrer';
delete from public.nodes where id = 'ator_Francisco_Serrano_Gustavo';

-- 'Gabriel Braga Nunes –\xa0 Duque de Ega' -> ['Gabriel Braga Nunes'] (personagem: Duque de Ega)
update public.edges set source_id = 'ator_Gabriel_Braga_Nunes' where id = 'ator_Gabriel_Braga_Nunes__Duque_de_Ega_acted_in_novela_Liberdade_Liberdade';
update public.edges set personagem = 'Duque de Ega' where id = 'ator_Gabriel_Braga_Nunes__Duque_de_Ega_acted_in_novela_Liberdade_Liberdade';
delete from public.nodes where id = 'ator_Gabriel_Braga_Nunes__Duque_de_Ega';

-- 'Gil Coelho –\xa0 Guido' -> ['Gil Coelho'] (personagem: Guido)
update public.edges set source_id = 'ator_Gil_Coelho' where id = 'ator_Gil_Coelho__Guido_acted_in_novela_Malhao_2011';
update public.edges set personagem = 'Guido' where id = 'ator_Gil_Coelho__Guido_acted_in_novela_Malhao_2011';
delete from public.nodes where id = 'ator_Gil_Coelho__Guido';

-- 'Giovanna Ferrer –\xa0 Michele' -> ['Giovanna Ferrer'] (personagem: Michele)
update public.nodes set name = 'Giovanna Ferrer' where id = 'ator_Giovanna_Ferrer__Michele';
update public.edges set personagem = 'Michele' where id = 'ator_Giovanna_Ferrer__Michele_acted_in_novela_Malhao_2011';

-- 'Giovanna Rispoli –\xa0Jojô' -> ['Giovanna Rispoli'] (personagem: Jojô)
update public.edges set source_id = 'ator_Giovanna_Rispoli' where id = 'ator_Giovanna_Rispoli__Joj_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Jojô' where id = 'ator_Giovanna_Rispoli__Joj_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Giovanna_Rispoli__Joj';

-- 'Gloria Pires\xa0– Beatriz Amaral Rangel' -> ['Gloria Pires'] (personagem: Beatriz Amaral Rangel)
update public.edges set source_id = 'ator_Gloria_Pires' where id = 'ator_Gloria_Pires__Beatriz_Amaral_Rangel_acted_in_novela_Babilnia';
update public.edges set personagem = 'Beatriz Amaral Rangel' where id = 'ator_Gloria_Pires__Beatriz_Amaral_Rangel_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Gloria_Pires__Beatriz_Amaral_Rangel';

-- 'Ida Gomes\xa0– Condessa Matilde' -> ['Ida Gomes'] (personagem: Condessa Matilde)
update public.edges set source_id = 'ator_Ida_Gomes' where id = 'ator_Ida_Gomes__Condessa_Matilde_acted_in_novela_A_ltima_Valsa';
update public.edges set personagem = 'Condessa Matilde' where id = 'ator_Ida_Gomes__Condessa_Matilde_acted_in_novela_A_ltima_Valsa';
delete from public.nodes where id = 'ator_Ida_Gomes__Condessa_Matilde';

-- 'Jackson Antunes –\xa0 Juarez' -> ['Jackson Antunes'] (personagem: Juarez)
update public.edges set source_id = 'ator_Jackson_Antunes' where id = 'ator_Jackson_Antunes__Juarez_acted_in_novela_Malhao_2011';
update public.edges set personagem = 'Juarez' where id = 'ator_Jackson_Antunes__Juarez_acted_in_novela_Malhao_2011';
delete from public.nodes where id = 'ator_Jackson_Antunes__Juarez';

-- 'Jacques Lagoa –\xa0Renato' -> ['Jacques Lagoa'] (personagem: Renato)
update public.edges set source_id = 'ator_Jacques_Lagoa' where id = 'ator_Jacques_Lagoa__Renato_acted_in_novela_Gina';
update public.edges set personagem = 'Renato' where id = 'ator_Jacques_Lagoa__Renato_acted_in_novela_Gina';
delete from public.nodes where id = 'ator_Jacques_Lagoa__Renato';

-- 'Jeniffer Nascimento –Tânia' -> ['Jeniffer Nascimento'] (personagem: Tânia)
update public.edges set source_id = 'ator_Jeniffer_Nascimento' where id = 'ator_Jeniffer_Nascimento_Tnia_acted_in_novela_Pega_Pega';
update public.edges set personagem = 'Tânia' where id = 'ator_Jeniffer_Nascimento_Tnia_acted_in_novela_Pega_Pega';
delete from public.nodes where id = 'ator_Jeniffer_Nascimento_Tnia';

-- 'Joana Fomm\xa0– a desconhecida' -> ['Joana Fomm'] (personagem: a desconhecida)
update public.edges set source_id = 'ator_Joana_Fomm' where id = 'ator_Joana_Fomm__a_desconhecida_acted_in_novela_A_ltima_Valsa';
update public.edges set personagem = 'a desconhecida' where id = 'ator_Joana_Fomm__a_desconhecida_acted_in_novela_A_ltima_Valsa';
delete from public.nodes where id = 'ator_Joana_Fomm__a_desconhecida';

-- 'Juan Paiva –\xa0Wesley' -> ['Juan Paiva'] (personagem: Wesley)
update public.edges set source_id = 'ator_Juan_Paiva' where id = 'ator_Juan_Paiva__Wesley_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Wesley' where id = 'ator_Juan_Paiva__Wesley_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Juan_Paiva__Wesley';

-- 'Juca de Oliveira\xa0– Natanael' -> ['Juca de Oliveira'] (personagem: Natanael)
update public.edges set source_id = 'ator_Juca_de_Oliveira' where id = 'ator_Juca_de_Oliveira__Natanael_acted_in_novela_O_Outro_Lado_do_Paraso';
update public.edges set personagem = 'Natanael' where id = 'ator_Juca_de_Oliveira__Natanael_acted_in_novela_O_Outro_Lado_do_Paraso';
delete from public.nodes where id = 'ator_Juca_de_Oliveira__Natanael';

-- 'Juliana Lohmann –\xa0 Debora' -> ['Juliana Lohmann'] (personagem: Debora)
update public.edges set source_id = 'ator_Juliana_Lohmann' where id = 'ator_Juliana_Lohmann__Debora_acted_in_novela_Malhao_2011';
update public.edges set personagem = 'Debora' where id = 'ator_Juliana_Lohmann__Debora_acted_in_novela_Malhao_2011';
delete from public.nodes where id = 'ator_Juliana_Lohmann__Debora';

-- 'Juliana Paes\xa0–\xa0Carolina' -> ['Juliana Paes'] (personagem: Carolina)
update public.edges set source_id = 'ator_Juliana_Paes' where id = 'ator_Juliana_Paes__Carolina_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Carolina' where id = 'ator_Juliana_Paes__Carolina_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Juliana_Paes__Carolina';

-- 'Juliana Paiva –\xa0Cassandra' -> ['Juliana Paiva'] (personagem: Cassandra)
update public.edges set source_id = 'ator_Juliana_Paiva' where id = 'ator_Juliana_Paiva__Cassandra_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Cassandra' where id = 'ator_Juliana_Paiva__Cassandra_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Juliana_Paiva__Cassandra';

-- 'Julianne Trevisol –\xa0Maria Luiza, a Lu' -> ['Julianne Trevisol'] (personagem: Maria Luiza, a Lu)
update public.edges set source_id = 'ator_Julianne_Trevisol' where id = 'ator_Julianne_Trevisol__Maria_Luiza_a_Lu_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Maria Luiza, a Lu' where id = 'ator_Julianne_Trevisol__Maria_Luiza_a_Lu_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Julianne_Trevisol__Maria_Luiza_a_Lu';

-- 'Junior Madalena –\xa0 Franja' -> ['Junior Madalena'] (personagem: Franja)
update public.nodes set name = 'Junior Madalena' where id = 'ator_Junior_Madalena__Franja';
update public.edges set personagem = 'Franja' where id = 'ator_Junior_Madalena__Franja_acted_in_novela_Malhao_2010';

-- 'Kadu Moliterno\xa0–\xa0 Nelson' -> ['Kadu Moliterno'] (personagem: Nelson)
update public.edges set source_id = 'ator_Kadu_Moliterno' where id = 'ator_Kadu_Moliterno__Nelson_acted_in_novela_Malhao_2011';
update public.edges set personagem = 'Nelson' where id = 'ator_Kadu_Moliterno__Nelson_acted_in_novela_Malhao_2011';
delete from public.nodes where id = 'ator_Kadu_Moliterno__Nelson';

-- 'Kiko Vianello –\xa0 Inspetor Moraes' -> ['Kiko Vianello'] (personagem: Inspetor Moraes)
update public.nodes set name = 'Kiko Vianello' where id = 'ator_Kiko_Vianello__Inspetor_Moraes';
update public.edges set personagem = 'Inspetor Moraes' where id = 'ator_Kiko_Vianello__Inspetor_Moraes_acted_in_novela_Malhao_2010';

-- 'Kátia D’ Angelo' -> ['Kátia D’Angelo']
update public.edges set source_id = 'ator_Ktia_DAngelo' where id = 'ator_Ktia_D_Angelo_acted_in_novela_As_Trs_Marias';
delete from public.nodes where id = 'ator_Ktia_D_Angelo';

-- 'Leona Cavalli –\xa0Gilda' -> ['Leona Cavalli'] (personagem: Gilda)
update public.edges set source_id = 'ator_Leona_Cavalli' where id = 'ator_Leona_Cavalli__Gilda_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Gilda' where id = 'ator_Leona_Cavalli__Gilda_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Leona_Cavalli__Gilda';

-- 'Lilia Cabral\xa0– Virgínia' -> ['Lilia Cabral'] (personagem: Virgínia)
update public.edges set source_id = 'ator_Lilia_Cabral' where id = 'ator_Lilia_Cabral__Virgnia_acted_in_novela_Liberdade_Liberdade';
update public.edges set personagem = 'Virgínia' where id = 'ator_Lilia_Cabral__Virgnia_acted_in_novela_Liberdade_Liberdade';
delete from public.nodes where id = 'ator_Lilia_Cabral__Virgnia';

-- 'Luiz Felipe Melo (Valentim' -> ['Luiz Felipe Melo'] (personagem: Valentim)
update public.nodes set name = 'Luiz Felipe Melo' where id = 'ator_Luiz_Felipe_Melo_Valentim';
update public.edges set personagem = 'Valentim, Anos 80' where id = 'ator_Luiz_Felipe_Melo_Valentim_acted_in_novela_Os_Dias_Eram_Assim';

-- 'Luiza Casé –\xa0 Lorelai' -> ['Luiza Casé'] (personagem: Lorelai)
update public.nodes set name = 'Luiza Casé' where id = 'ator_Luiza_Cas__Lorelai';
update public.edges set personagem = 'Lorelai' where id = 'ator_Luiza_Cas__Lorelai_acted_in_novela_Malhao_2010';

-- 'Marcio Ribeiro –\xa0 Professor Romero' -> ['Marcio Ribeiro'] (personagem: Professor Romero)
update public.nodes set name = 'Marcio Ribeiro' where id = 'ator_Marcio_Ribeiro__Professor_Romero';
update public.edges set personagem = 'Professor Romero' where id = 'ator_Marcio_Ribeiro__Professor_Romero_acted_in_novela_Malhao_2010';

-- 'Marco Nanini\xa0– Simões' -> ['Marco Nanini'] (personagem: Simões)
update public.edges set source_id = 'ator_Marco_Nanini' where id = 'ator_Marco_Nanini__Simes_acted_in_novela_A_Patota';
update public.edges set personagem = 'Simões' where id = 'ator_Marco_Nanini__Simes_acted_in_novela_A_Patota';
delete from public.nodes where id = 'ator_Marco_Nanini__Simes';

-- 'Marcos Caruso\xa0– Arlindo' -> ['Marcos Caruso'] (personagem: Arlindo)
update public.edges set source_id = 'ator_Marcos_Caruso' where id = 'ator_Marcos_Caruso__Arlindo_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Arlindo' where id = 'ator_Marcos_Caruso__Arlindo_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Marcos_Caruso__Arlindo';

-- 'Marcos Palmeira\xa0– Aderbal Pimenta' -> ['Marcos Palmeira'] (personagem: Aderbal Pimenta)
update public.edges set source_id = 'ator_Marcos_Palmeira' where id = 'ator_Marcos_Palmeira__Aderbal_Pimenta_acted_in_novela_Babilnia';
update public.edges set personagem = 'Aderbal Pimenta' where id = 'ator_Marcos_Palmeira__Aderbal_Pimenta_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Marcos_Palmeira__Aderbal_Pimenta';

-- 'Marcos Palmeira\xa0– Sandro' -> ['Marcos Palmeira'] (personagem: Sandro)
update public.edges set source_id = 'ator_Marcos_Palmeira' where id = 'ator_Marcos_Palmeira__Sandro_acted_in_novela_Cheias_de_Charme';
update public.edges set personagem = 'Sandro' where id = 'ator_Marcos_Palmeira__Sandro_acted_in_novela_Cheias_de_Charme';
delete from public.nodes where id = 'ator_Marcos_Palmeira__Sandro';

-- 'Marina Ruy Barbosa –\xa0Eliza' -> ['Marina Ruy Barbosa'] (personagem: Eliza)
update public.edges set source_id = 'ator_Marina_Ruy_Barbosa' where id = 'ator_Marina_Ruy_Barbosa__Eliza_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Eliza' where id = 'ator_Marina_Ruy_Barbosa__Eliza_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Marina_Ruy_Barbosa__Eliza';

-- 'Mateus Solano\xa0– Rubião' -> ['Mateus Solano'] (personagem: Rubião)
update public.edges set source_id = 'ator_Mateus_Solano' where id = 'ator_Mateus_Solano__Rubio_acted_in_novela_Liberdade_Liberdade';
update public.edges set personagem = 'Rubião' where id = 'ator_Mateus_Solano__Rubio_acted_in_novela_Liberdade_Liberdade';
delete from public.nodes where id = 'ator_Mateus_Solano__Rubio';

-- 'Mel Maia\xa0– Joaquina/Rosa' -> ['Mel Maia'] (personagem: Joaquina/Rosa)
update public.edges set source_id = 'ator_Mel_Maia' where id = 'ator_Mel_Maia__JoaquinaRosa_acted_in_novela_Liberdade_Liberdade';
update public.edges set personagem = 'Joaquina/Rosa' where id = 'ator_Mel_Maia__JoaquinaRosa_acted_in_novela_Liberdade_Liberdade';
delete from public.nodes where id = 'ator_Mel_Maia__JoaquinaRosa';

-- 'Monah Delacy –' -> ['Monah Delacy']
update public.edges set source_id = 'ator_Monah_Delacy' where id = 'ator_Monah_Delacy__acted_in_novela_Locomotivas';
delete from public.nodes where id = 'ator_Monah_Delacy_';

-- 'Na trilha sonora da segunda temporada de Malhação Múltipla Escolha fizeram sucesso as músicas: Amor de Verdade, de Paulo Ricardo' -> APAGAR
delete from public.nodes where id = 'ator_Na_trilha_sonora_da_segunda_temporada_de_Malhao_Mltipla_Escolha_fizeram_sucesso_as_msicas_Amor_de_Verdade_de_Paulo_Ricardo';  -- arestas saem em cascata

-- 'Nathalia Timberg\xa0– Estela Marcondes' -> ['Nathalia Timberg'] (personagem: Estela Marcondes)
update public.edges set source_id = 'ator_Nathalia_Timberg' where id = 'ator_Nathalia_Timberg__Estela_Marcondes_acted_in_novela_Babilnia';
update public.edges set personagem = 'Estela Marcondes' where id = 'ator_Nathalia_Timberg__Estela_Marcondes_acted_in_novela_Babilnia';
delete from public.nodes where id = 'ator_Nathalia_Timberg__Estela_Marcondes';

-- 'Nelson Xavier\xa0– Ananda' -> ['Nelson Xavier'] (personagem: Ananda)
update public.edges set source_id = 'ator_Nelson_Xavier' where id = 'ator_Nelson_Xavier__Ananda_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Ananda' where id = 'ator_Nelson_Xavier__Ananda_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Nelson_Xavier__Ananda';

-- 'Neuza Amaral\xa0– Helena' -> ['Neuza Amaral'] (personagem: Helena)
update public.edges set source_id = 'ator_Neuza_Amaral' where id = 'ator_Neuza_Amaral__Helena_acted_in_novela_Anastcia_a_Mulher_sem_Destino';
update public.edges set personagem = 'Helena' where id = 'ator_Neuza_Amaral__Helena_acted_in_novela_Anastcia_a_Mulher_sem_Destino';
delete from public.nodes where id = 'ator_Neuza_Amaral__Helena';

-- 'Ney Sant’ Anna' -> ['Ney Sant’Anna']
update public.edges set source_id = 'ator_Ney_SantAnna' where id = 'ator_Ney_Sant_Anna_acted_in_novela_Chega_Mais';
delete from public.nodes where id = 'ator_Ney_Sant_Anna';

-- 'Nicette Bruno\xa0– Santinha' -> ['Nicette Bruno'] (personagem: Santinha)
update public.edges set source_id = 'ator_Nicette_Bruno' where id = 'ator_Nicette_Bruno__Santinha_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Santinha' where id = 'ator_Nicette_Bruno__Santinha_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Nicette_Bruno__Santinha';

-- 'Norma Blum\xa0– Clara de Olemberg' -> ['Norma Blum'] (personagem: Clara de Olemberg)
update public.edges set source_id = 'ator_Norma_Blum' where id = 'ator_Norma_Blum__Clara_de_Olemberg_acted_in_novela_A_ltima_Valsa';
update public.edges set personagem = 'Clara de Olemberg' where id = 'ator_Norma_Blum__Clara_de_Olemberg_acted_in_novela_A_ltima_Valsa';
delete from public.nodes where id = 'ator_Norma_Blum__Clara_de_Olemberg';

-- 'Norma Blum\xa0– Mama Francesca' -> ['Norma Blum'] (personagem: Mama Francesca)
update public.edges set source_id = 'ator_Norma_Blum' where id = 'ator_Norma_Blum__Mama_Francesca_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Mama Francesca' where id = 'ator_Norma_Blum__Mama_Francesca_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Norma_Blum__Mama_Francesca';

-- 'Othon Bastos\xa0– Dr. Fernando' -> ['Othon Bastos'] (personagem: Dr. Fernando)
update public.edges set source_id = 'ator_Othon_Bastos' where id = 'ator_Othon_Bastos__Dr_Fernando_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Dr. Fernando' where id = 'ator_Othon_Bastos__Dr_Fernando_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Othon_Bastos__Dr_Fernando';

-- 'Pablo Sanábio –\xa0Max' -> ['Pablo Sanábio'] (personagem: Max)
update public.edges set source_id = 'ator_Pablo_Sanbio' where id = 'ator_Pablo_Sanbio__Max_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Max' where id = 'ator_Pablo_Sanbio__Max_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Pablo_Sanbio__Max';

-- 'Patrícia Costa –\xa0Cleide' -> ['Patrícia Costa'] (personagem: Cleide)
update public.nodes set name = 'Patrícia Costa' where id = 'ator_Patrcia_Costa__Cleide';
update public.edges set personagem = 'Cleide' where id = 'ator_Patrcia_Costa__Cleide_acted_in_novela_Totalmente_Demais';

-- 'Paulo Padilha –Dantolo' -> ['Paulo Padilha'] (personagem: Dantolo)
update public.edges set source_id = 'ator_Paulo_Padilha' where id = 'ator_Paulo_Padilha_Dantolo_acted_in_novela_A_Ponte_dos_Suspiros';
update public.edges set personagem = 'Dantolo' where id = 'ator_Paulo_Padilha_Dantolo_acted_in_novela_A_Ponte_dos_Suspiros';
delete from public.nodes where id = 'ator_Paulo_Padilha_Dantolo';

-- 'Pedro Paulo Rangel\xa0– Zé Antônio' -> ['Pedro Paulo Rangel'] (personagem: Zé Antônio)
update public.edges set source_id = 'ator_Pedro_Paulo_Rangel' where id = 'ator_Pedro_Paulo_Rangel__Z_Antnio_acted_in_novela_A_Patota';
update public.edges set personagem = 'Zé Antônio' where id = 'ator_Pedro_Paulo_Rangel__Z_Antnio_acted_in_novela_A_Patota';
delete from public.nodes where id = 'ator_Pedro_Paulo_Rangel__Z_Antnio';

-- 'Pedroca Monteiro)' -> ['Pedroca Monteiro']
update public.nodes set name = 'Pedroca Monteiro' where id = 'ator_Pedroca_Monteiro';

-- 'Pierre Baitelli –\xa0 Douglas' -> ['Pierre Baitelli'] (personagem: Douglas)
update public.edges set source_id = 'ator_Pierre_Baitelli' where id = 'ator_Pierre_Baitelli__Douglas_acted_in_novela_Malhao_2011';
update public.edges set personagem = 'Douglas' where id = 'ator_Pierre_Baitelli__Douglas_acted_in_novela_Malhao_2011';
delete from public.nodes where id = 'ator_Pierre_Baitelli__Douglas';

-- 'Ranieri Gonzalez –\xa0 Geraldo' -> ['Ranieri Gonzalez'] (personagem: Geraldo)
update public.edges set source_id = 'ator_Ranieri_Gonzalez' where id = 'ator_Ranieri_Gonzalez__Geraldo_acted_in_novela_Malhao_2010';
update public.edges set personagem = 'Geraldo' where id = 'ator_Ranieri_Gonzalez__Geraldo_acted_in_novela_Malhao_2010';
delete from public.nodes where id = 'ator_Ranieri_Gonzalez__Geraldo';

-- 'Regina Sampaio –\xa0Dona Euzébia' -> ['Regina Sampaio'] (personagem: Dona Euzébia)
update public.edges set source_id = 'ator_Regina_Sampaio' where id = 'ator_Regina_Sampaio__Dona_Euzbia_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Dona Euzébia' where id = 'ator_Regina_Sampaio__Dona_Euzbia_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Regina_Sampaio__Dona_Euzbia';

-- 'Reginaldo Faria\xa0– Venceslau' -> ['Reginaldo Faria'] (personagem: Venceslau)
update public.edges set source_id = 'ator_Reginaldo_Faria' where id = 'ator_Reginaldo_Faria__Venceslau_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Venceslau' where id = 'ator_Reginaldo_Faria__Venceslau_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Reginaldo_Faria__Venceslau';

-- 'Reginaldo Faria\xa0–\xa0Maurice' -> ['Reginaldo Faria'] (personagem: Maurice)
update public.edges set source_id = 'ator_Reginaldo_Faria' where id = 'ator_Reginaldo_Faria__Maurice_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Maurice' where id = 'ator_Reginaldo_Faria__Maurice_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Reginaldo_Faria__Maurice';

-- 'Renata Sorrah\xa0– Gláucia Beatriz Pacheco Marra' -> ['Renata Sorrah'] (personagem: Gláucia Beatriz Pacheco Marra)
update public.edges set source_id = 'ator_Renata_Sorrah' where id = 'ator_Renata_Sorrah__Glucia_Beatriz_Pacheco_Marra_acted_in_novela_Gerao_Brasil';
update public.edges set personagem = 'Gláucia Beatriz Pacheco Marra' where id = 'ator_Renata_Sorrah__Glucia_Beatriz_Pacheco_Marra_acted_in_novela_Gerao_Brasil';
delete from public.nodes where id = 'ator_Renata_Sorrah__Glucia_Beatriz_Pacheco_Marra';

-- 'Roberto Bomfim\xa0– Pingo d’Água' -> ['Roberto Bomfim'] (personagem: Pingo d’Água)
update public.edges set source_id = 'ator_Roberto_Bomfim' where id = 'ator_Roberto_Bomfim__Pingo_dgua_acted_in_novela_Maria_Maria';
update public.edges set personagem = 'Pingo d’Água' where id = 'ator_Roberto_Bomfim__Pingo_dgua_acted_in_novela_Maria_Maria';
delete from public.nodes where id = 'ator_Roberto_Bomfim__Pingo_dgua';

-- 'Rodrigo Lombardi\xa0– Theo' -> ['Rodrigo Lombardi'] (personagem: Theo)
update public.edges set source_id = 'ator_Rodrigo_Lombardi' where id = 'ator_Rodrigo_Lombardi__Theo_acted_in_novela_Salve_Jorge';
update public.edges set personagem = 'Theo' where id = 'ator_Rodrigo_Lombardi__Theo_acted_in_novela_Salve_Jorge';
delete from public.nodes where id = 'ator_Rodrigo_Lombardi__Theo';

-- 'Ronny Kriwat –\xa0 Theo' -> ['Ronny Kriwat'] (personagem: Theo)
update public.edges set source_id = 'ator_Ronny_Kriwat' where id = 'ator_Ronny_Kriwat__Theo_acted_in_novela_Malhao_2010';
update public.edges set personagem = 'Theo' where id = 'ator_Ronny_Kriwat__Theo_acted_in_novela_Malhao_2010';
delete from public.nodes where id = 'ator_Ronny_Kriwat__Theo';

-- 'Sérgio Malheiros –\xa0Jacaré' -> ['Sérgio Malheiros'] (personagem: Jacaré)
update public.edges set source_id = 'ator_Srgio_Malheiros' where id = 'ator_Srgio_Malheiros__Jacar_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Jacaré' where id = 'ator_Srgio_Malheiros__Jacar_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Srgio_Malheiros__Jacar';

-- 'Tetê Pritzl –\xa0Gracinha' -> ['Tetê Pritzl'] (personagem: Gracinha)
update public.edges set source_id = 'ator_Tet_Pritzl' where id = 'ator_Tet_Pritzl__Gracinha_acted_in_novela_Gina';
update public.edges set personagem = 'Gracinha' where id = 'ator_Tet_Pritzl__Gracinha_acted_in_novela_Gina';
delete from public.nodes where id = 'ator_Tet_Pritzl__Gracinha';

-- 'Thaís Melchior –\xa0 Cristal' -> ['Thaís Melchior'] (personagem: Cristal)
update public.nodes set name = 'Thaís Melchior' where id = 'ator_Thas_Melchior__Cristal';
update public.edges set personagem = 'Cristal' where id = 'ator_Thas_Melchior__Cristal_acted_in_novela_Malhao_2011';

-- 'Thiago Lacerda\xa0– Tiradentes' -> ['Thiago Lacerda'] (personagem: Tiradentes)
update public.edges set source_id = 'ator_Thiago_Lacerda' where id = 'ator_Thiago_Lacerda__Tiradentes_acted_in_novela_Liberdade_Liberdade';
update public.edges set personagem = 'Tiradentes' where id = 'ator_Thiago_Lacerda__Tiradentes_acted_in_novela_Liberdade_Liberdade';
delete from public.nodes where id = 'ator_Thiago_Lacerda__Tiradentes';

-- 'Thiago Lacerda\xa0– Toni' -> ['Thiago Lacerda'] (personagem: Toni)
update public.edges set source_id = 'ator_Thiago_Lacerda' where id = 'ator_Thiago_Lacerda__Toni_acted_in_novela_Joia_Rara';
update public.edges set personagem = 'Toni' where id = 'ator_Thiago_Lacerda__Toni_acted_in_novela_Joia_Rara';
delete from public.nodes where id = 'ator_Thiago_Lacerda__Toni';

-- 'Tony Ramos e a esposa, Lidiane' -> ['Tony Ramos'] (personagem: participação especial)
update public.edges set source_id = 'ator_Tony_Ramos' where id = 'ator_Tony_Ramos_e_a_esposa_Lidiane_acted_in_novela_Duas_Caras';
update public.edges set personagem = 'participação especial' where id = 'ator_Tony_Ramos_e_a_esposa_Lidiane_acted_in_novela_Duas_Caras';
delete from public.nodes where id = 'ator_Tony_Ramos_e_a_esposa_Lidiane';

-- 'Vera Fischer\xa0– Irina' -> ['Vera Fischer'] (personagem: Irina)
update public.edges set source_id = 'ator_Vera_Fischer' where id = 'ator_Vera_Fischer__Irina_acted_in_novela_Salve_Jorge';
update public.edges set personagem = 'Irina' where id = 'ator_Vera_Fischer__Irina_acted_in_novela_Salve_Jorge';
delete from public.nodes where id = 'ator_Vera_Fischer__Irina';

-- 'Virginia Cavendish –\xa0 Helena' -> ['Virginia Cavendish'] (personagem: Helena)
update public.edges set source_id = 'ator_Virginia_Cavendish' where id = 'ator_Virginia_Cavendish__Helena_acted_in_novela_Malhao_2011';
update public.edges set personagem = 'Helena' where id = 'ator_Virginia_Cavendish__Helena_acted_in_novela_Malhao_2011';
delete from public.nodes where id = 'ator_Virginia_Cavendish__Helena';

-- 'Wendell Bendelack –\xa0Silas' -> ['Wendell Bendelack'] (personagem: Silas)
update public.edges set source_id = 'ator_Wendell_Bendelack' where id = 'ator_Wendell_Bendelack__Silas_acted_in_novela_Totalmente_Demais';
update public.edges set personagem = 'Silas' where id = 'ator_Wendell_Bendelack__Silas_acted_in_novela_Totalmente_Demais';
delete from public.nodes where id = 'ator_Wendell_Bendelack__Silas';

-- 'Zilka Sallaberry\xa0– Lorena' -> ['Zilka Sallaberry'] (personagem: Lorena)
update public.edges set source_id = 'ator_Zilka_Sallaberry' where id = 'ator_Zilka_Sallaberry__Lorena_acted_in_novela_A_ltima_Valsa';
update public.edges set personagem = 'Lorena' where id = 'ator_Zilka_Sallaberry__Lorena_acted_in_novela_A_ltima_Valsa';
delete from public.nodes where id = 'ator_Zilka_Sallaberry__Lorena';

-- 'halma de Freitas' -> ['Thalma de Freitas']
update public.edges set source_id = 'ator_Thalma_de_Freitas' where id = 'ator_halma_de_Freitas_acted_in_novela_Bang_Bang';
delete from public.nodes where id = 'ator_halma_de_Freitas';

-- 'lSelton Mello' -> ['Selton Mello']
update public.edges set source_id = 'ator_Selton_Mello' where id = 'ator_lSelton_Mello_acted_in_novela_A_Prxima_Vtima';
delete from public.nodes where id = 'ator_lSelton_Mello';

-- 'lberto Perez' -> ['Alberto Perez']
update public.edges set source_id = 'ator_Alberto_Perez' where id = 'ator_lberto_Perez_acted_in_novela_O_Rei_do_Gado';
delete from public.nodes where id = 'ator_lberto_Perez';

-- 'lsabelle Colmenero' -> ['Isabelle Colmenero']
update public.nodes set name = 'Isabelle Colmenero' where id = 'ator_lsabelle_Colmenero';

-- 'lsley Clare' -> ['Isley Clare']
update public.nodes set name = 'Isley Clare' where id = 'ator_lsley_Clare';

-- 'lva Niño' -> ['Iva Niño']
update public.nodes set name = 'Iva Niño' where id = 'ator_lva_Nio';

-- 'osé Augusto Branco' -> ['José Augusto Branco']
update public.edges set source_id = 'ator_Jos_Augusto_Branco' where id = 'ator_os_Augusto_Branco_acted_in_novela_Brega__Chique';
delete from public.nodes where id = 'ator_os_Augusto_Branco';

-- 'Élida L’ Astorina' -> ['Élida L’Astorina']
update public.edges set source_id = 'ator_lida_LAstorina' where id = 'ator_lida_L_Astorina_acted_in_novela_Marina_1980';
delete from public.nodes where id = 'ator_lida_L_Astorina';
