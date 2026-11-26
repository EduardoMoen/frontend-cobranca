# Sistema de Cobrança Escolar — Frontend

Aplicação Angular 19 com Angular Material, consumindo o **BackEndPy**
(Django + Django REST Framework, em `../BackEndPy/api-cobranca`).

## Requisitos
- Node.js 20+ (testado com v24)
- BackEndPy publicado em `https://jw-cobranca.up.railway.app` (padrão nos dois ambientes)

## Subir o BackEndPy localmente (opcional)

Para usar um Django local, troque `BACKEND_URL` em `src/environments/environment.ts`
por `http://localhost:8000`.

```bash
cd BackEndPy/api-cobranca
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver        # http://localhost:8000
```

Sem `DATABASE_URL` o Django usa SQLite (`db.sqlite3`).

**Importante:** o usuário precisa ter um **escritório** definido no admin do Django
(`/admin/cobranca/usuario/`). Sem escritório, entidades, escolas, responsáveis, dívidas,
andamentos, lugares e posições vêm vazios.

## Frontend

```bash
cd FrontEnd
npm install
npm start          # http://localhost:4200
```

A URL da API fica em `src/environments/environment.ts` (`apiUrl` e `backendUrl`).

## Como o frontend conversa com o BackEndPy

Toda a tradução fica nos serviços (`core/services/crud.service.ts` e `domain.services.ts`);
as telas continuam usando os mesmos modelos.

| Assunto | BackEndPy | O que o frontend faz |
|---|---|---|
| Login | `POST /api/accounts/token/` → `access`/`refresh` | Lê usuário e escritório dos claims do JWT |
| Sessão | access 300 min, refresh 1 dia | Renova o access automaticamente em 401 |
| URLs | sempre com barra final | `CrudService` monta `/recurso/` e `/recurso/{id}/` |
| Paginação | páginas fixas de 100 (`?page=`) | Recorta 20/50/100 linhas; combos buscam todas as páginas |
| Filtros | só os do django-filter | Filtros que não existem (código, ano do índice) são feitos no cliente |
| Relações | leitura aninhada, escrita por id | Convertidas para `entidadeId`, `entidadeNome` etc. |
| Decimais | strings, casas fixas | Convertidos para número na leitura e com casas fixas na escrita |
| Escritório | obrigatório no POST de entidade, andamento, lugar e posições | Preenchido com o escritório do usuário logado |
| Banco, tipo de cobrança, alínea | id inteiro informado | Campo "Código" no cadastro |

## Funcionalidades do BackEndPy usadas na tela de Dívidas (menu "Ações")
- Calcular todas as dívidas do responsável (`/dividas/{responsavel}/calculado/{honorarios}/`)
- Zerar juros do responsável (`/dividas/{responsavel}/zerado/`)
- Extrato e carta do responsável (PDF/Word)
- Cartas da escola e da entidade (PDF/Word)

## Limitações do BackEndPy
- Não há API de usuários nem de troca de senha: o menu leva ao admin do Django.
- O token não informa `is_superuser`: as telas de cadastro geral ficam visíveis para todos
  (a API também não restringe esses endpoints). Para restringir, adicione em
  `accounts/tokens.py`: `token["is_superuser"] = user.is_superuser`.
- Filtros da dívida: entidade, responsável, nº da cobrança, código do aluno e ano.
