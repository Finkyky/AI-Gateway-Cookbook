---
title: "Capítulo 6: Autenticação, autorização e multi-inquilino"
seoTitle: "Autenticação, permissões e isolamento entre clientes"
description: "Separe a identificação de quem chama a API da autorização de acesso ao modelo e atribua o consumo à equipe certa."
---

# Capítulo 6: Autenticação, autorização e multi-inquilino

Três da manhã, um alerta dispara: alguém achou uma chave upstream num repositório público e já está gastando cota há horas.

Ao investigar, a chave é compartilhada por três serviços e um deles é um script de teste terceirizado. Os logs imprimem o cabeçalho `Authorization` inteiro. E revogar exige perguntar quem ainda usa.

Um gateway centraliza as chaves e facilita isso, desde que autenticação, autorização e isolamento sejam desenhados separadamente.

**Autenticação** é “quem é você”, **autorização** é “o que pode fazer” e **multi-inquilino** é “não pode ver os dados dos outros”.

<DemoFrame src="/demos/auth-rbac.html" title="Demo interativa · Capítulo 6" height="620px" />

## A chave do cliente não é a chave upstream

Para o usuário vai um token cliente (`sk-...`); as chaves reais ficam dentro do gateway. Nunca misture. Do token cliente: mostre o texto só na criação e guarde hash e prefixo; vincule a usuário, grupo, expiração, cota, modelos permitidos e IPs; permita desativar e rotacionar; verifique por prefixo e hash com cache curto no caminho quente.

As chaves upstream são criptografadas. A UI mostra no máximo uma impressão `sk-...abcd`; nunca volta para o cliente.

## O que fica num token

`user_id` / `group`, `key_prefix` / `key_hash`, `expires_at`, `quota_limit` / `used_quota`, `allowed_models` (com curingas), `allowed_ips`, `rpm_limit` / `tpm_limit`, `status`.

Regra: autenticação é consulta + cache, não regras complexas por requisição.

## Papéis, grupos e login corporativo

Não transforme todo admin em superusuário. Separe pelo menos “ver logs”, “editar canais” e “gerenciar usuários”.

Grupos são mais de negócio: modelos, canais e multiplicador de preço. Clientes grandes pedem OIDC, SAML SSO, SCIM e 2FA/Passkey. SCIM sincroniza membros, não é login. Em vários nós é preciso compartilhar chaves de sessão e criptografia, ou cookies deixam de funcionar.

## O que se esquece no multi-inquilino

- **Cache**: a chave tem só o prompt e o tenant A recebe a resposta do B.
- **Limites**: um contador global deixa um tenant consumir a cota de todos.
- **Logs**: tudo misturado sem filtro de permissão.
- **Afinidade**: a sessão de A fica presa à chave de B.
- **Ferramentas**: qualquer token chama todas as MCP.
- **Configuração**: um admin de tenant edita canais globais.

Um hábito simples: onde houver chave (cache, limite, lock, filtro de logs), pergunte “inclui o tenant?”.

## Para pensar

1. Por que não guardar tokens em texto puro? Se uma chave upstream precisa ser decifrada, como criptografar?
2. Projete uma política: só modelos gpt, 10 mil tokens por dia e no máximo 10 IPs.

::: details Uma camada a mais: detalhes de autenticação

O cache de auth reduz muito a carga no banco, mas ao revogar é preciso limpar o cache ou subir a versão; senão um token desativado continua por minutos. Credencial upstream inválida (401 do upstream) e token cliente inválido (401 do gateway) são coisas diferentes: a primeira devolve 502 e desativa a chave. Em vários nós compartilhe chaves de criptografia e sessão para TOTP, cookies e credenciais cifradas.
:::
