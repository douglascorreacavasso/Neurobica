# CAIN Studio R24 — Neuróbica 0.1.1

Integração incremental com a Fila de Contas existente. O gerador normal segue prioritário; após oito amostras repetidas, tenta receitas validadas previamente e depois planos aritméticos inéditos do planner R24, dentro de orçamento limitado. Somente adição/subtração não negativa, 1–3 passos; demais jogos e níveis mantêm motor original. A resposta é conferida independentemente. Sem alegações clínicas.

O CAIN usa localStorage separado (neurobica_cain_r24_v1), biblioteca de receitas, histórico, grafo R17 e adaptador neural CAIN 8-8-1 v2 com oito descritores objetivos. Estado frio: não treina com menos de 20 exemplos, 5 ciclos e ambas as classes; acima do limiar requer validação isolada. A resposta do jogador modifica exclusivamente grafo CAIN (o grafo nativo do jogo segue como antes). Não transfere pesos, perfis nem dados de outros programas. Fallback preserva gerador nativo quando armazenamento/planner falham.

Teste isolado de 12 verificações em Fila de Contas real: original 2+1=3, oito repetições, plano novo 2−2=0, resposta objetiva, persistência após reabertura e preservação de níveis não suportados; ver CAIN_R24_QA.json. Gancho QA limitado ao HTML interceptado, não incluído na produção. Nenhum perfil real aberto.

O bundle contém fontes oficiais do planner/graph/lab R17–R24 e um shim SHA-256 de execução local (vetor abc validado). Os arquivos originais de planejamento e adaptador v2 estão em cain24/. Não implica ganho de aprendizagem neural comprovado nem cobertura de todos os jogos.

A versão local usa atualização incremental do payload web preservando EXE frameless R2 anterior. O instalador completo reconstruído a partir da árvore histórica ainda não é homologado.
