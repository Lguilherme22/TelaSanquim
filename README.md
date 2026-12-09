# Colegio Sanquim - Sistema Academico

Aplicacao web MVC para administracao academica do Colegio Sanquim, desenvolvida com React, Axios, Node.js, Express e MySQL.

O repositorio separa o cliente em `frontend/` e a API em `backend/`. O `package.json` da raiz oferece comandos para instalar, desenvolver e iniciar os dois workspaces.

## Requisitos

- Node.js 22 ou superior
- npm

## Instalacao

Instale e inicie o MySQL Server. No MySQL Workbench, conecte ao servidor local e crie o schema:

```sql
CREATE DATABASE sanquim CHARACTER SET utf8mb4;
```

Copie `.env.example` para `.env` na raiz do repositorio e preencha as credenciais do MySQL. Edite `PORT` para escolher a porta local (o padrao e `3000`).

```powershell
npm install
npm start
```

O comando `npm start` compila o frontend, cria as tabelas no schema configurado, cria os usuarios demonstrativos quando o banco esta vazio e inicia o backend vinculado somente a `127.0.0.1`. Com a configuracao padrao, abra `http://127.0.0.1:3000`.

Para desenvolvimento com recarga automatica, abra dois terminais na raiz:

```powershell
npm run dev:backend
npm run dev:frontend
```

O Vite disponibiliza o frontend em `http://127.0.0.1:5173` e encaminha `/api` para o backend em `http://127.0.0.1:3000`. As duas portas podem ser alteradas em `.env`.

## Usuarios demonstrativos

| Perfil | Email | Senha |
|---|---|---|
| Administrador | admin@sanquim.local | Admin@2026 |
| Professor | professor@sanquim.local | Professor@2026 |
| Aluno | aluno@sanquim.local | Aluno@2026 |

Altere as credenciais demonstrativas em ambiente real. Os usuarios sao criados automaticamente na primeira inicializacao.

## Estrutura MVC

- `backend/config/`: pool MySQL e configuracao de uploads
- `backend/controllers/`: handlers divididos por autenticacao e perfil
- `backend/database/`: schema MySQL
- `backend/middlewares/`: autenticacao, perfis e protecao CSRF
- `backend/models/`: entidades e acesso aos dados
- `backend/routes/`: mapeamento de URLs para controllers
- `backend/storage/uploads/`: documentos privados enviados
- `frontend/src/`: views React e estilos
- `frontend/public/`: assets estaticos como a logo
- `backend/public/`: build do Vite, gerado automaticamente

## Configuracao local

- `PORT`: porta local do backend (padrao `3000`)
- `VITE_PORT`: porta local do servidor de desenvolvimento React (padrao `5173`)
- `MYSQL_HOST`: host MySQL (padrao `127.0.0.1`)
- `MYSQL_PORT`: porta MySQL (padrao `3306`)
- `MYSQL_DATABASE`: schema MySQL (padrao `sanquim`)
- `MYSQL_USER` e `MYSQL_PASSWORD`: credenciais do MySQL
- `SESSION_SECRET`: segredo da sessao; substitua o valor de exemplo antes de publicar o sistema

As tabelas sao criadas a partir de `backend/database/sanquim.sql` na inicializacao. Depois, conecte o Workbench ao mesmo host, porta e schema e consulte, por exemplo:

```sql
USE sanquim;
SELECT id, tipo, nome, email FROM usuario;
```

O arquivo `backend/database/sanquim.sqlite`, se existir de uma execucao anterior, e apenas um backup: os dados SQLite nao sao importados automaticamente para o MySQL.

## Funcionalidades

- login por perfil, logout e protecao de rotas
- administracao de usuarios, cursos, turmas, disciplinas e atribuicoes
- matriculas, documentos e validacao
- turmas associadas ao professor
- lancamento e correcao autenticada de notas
- registro e consulta de frequencia
- painel, boletim, frequencia, dados e matricula do aluno
- senha com bcrypt, consultas parametrizadas, CSRF e cookies HTTP-only
- interface React responsiva integrada a API Axios

Os arquivos enviados ficam em `backend/storage/uploads/`, sao entregues por rota autorizada e aceitam PDF, JPG ou PNG, com limite de 5 MB.

## Limitacoes da versao local

- Recuperacao de senha por email nao esta configurada.
- O Express usa armazenamento de sessao em memoria; para publicacao, configure um armazenamento de sessao persistente.
- O MySQL Server precisa estar instalado e ativo localmente.
- Planeje backup e acesso seguro antes de uso institucional.
