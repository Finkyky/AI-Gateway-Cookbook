---
title: "Capítulo 13: Segurança, controle de riscos e conformidade"
seoTitle: "Proteção de dados e mascaramento de logs em IA"
description: "Identifique dados confidenciais nas requisições e respostas e decida o que manter para suporte e auditoria."
---

# Capítulo 13: Segurança, controle de riscos e conformidade

Incidentes raramente começam com “fomos hackeados”; começam com “achávamos que só era acessível pela intranet”.

Um gateway de IA é muito atrativo: guarda todas as chaves upstream, todo prompt e resposta passa por ele, e o console permite editar canais, multiplicadores e exportar dados. Pense “quem ataca e como” antes de decorar termos.

| Ator | Como ataca | Defesa principal |
|---|---|---|
| Externo não autorizado | Roubo de chave, flood de API, stuffing | Verificação de token, limites, allowlist de IP, 2FA |
| Tenant autorizado | Ler dados alheios, chamar ferramentas proibidas | Isolamento, ACL de ferramentas, mascarar logs |
| Insider | Exportar chaves, alterar preços, ler logs | RBAC, auditoria, dupla confirmação |
| Provedor upstream | Respostas maliciosas ou estranhas | Validação, fallback, moderação |
| Cadeia de suprimentos | Plugins maliciosos, dependências vulneráveis | Sandbox, auditoria de dependências, menor privilégio |

<DemoFrame src="/demos/security-ssrf.html" title="Demo interativa · Capítulo 13" height="620px" />

## Chaves merecem cuidado de cartão bancário

Cifre as chaves em repouso; a chave mestre fica em variáveis de ambiente ou KMS, nunca no banco nem no Git. A UI mostra prefixo ou impressão; nada de download em claro. Exportar exige aprovação e auditoria.

Rotacione assim: adicionar chave nova → canary → remover antiga. Nunca coloque `Authorization` ou `api_key` em logs, erros ou traces. Já vimos um incidente por logar chave.

## SSRF: não deixe o gateway explorar a intranet

URLs upstream, callbacks e URLs de imagem do usuário podem ser abusadas para SSRF. Só HTTP/HTTPS; bloqueie `file://`. Resolva DNS e rejeite IP privado, loopback e link-local. Hosts upstream ficam em allowlist de admin; limite redirecionamentos e destinos.

```go
u, err := url.Parse(raw)
if err != nil || (u.Scheme != "https" && u.Scheme != "http") { return errors.New("invalid scheme") }
ips, _ := net.LookupIP(u.Hostname())
for _, ip := range ips {
  if ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast() { return errors.New("blocked") }
}
```

## Segurança de conteúdo não é um filtro só

Entrada: mascarar PII, filtrar conteúdo proibido, detectar injeção de prompt. Saída: moderação, revisão de comandos e links. Templates e decoradores de prompt restringem comportamento.

Mas seja honesto: guardrails reduzem risco, não garantem segurança. Uma instrução escondida numa página pode fazer o modelo chamar uma ferramenta indevida; o modelo também alucina. Em alto risco, mantenha revisão humana e validação da aplicação.

## Antifraude

Detecte picos curtos, IPs suspeitos e combinações raras de modelos. Em roubo: revogue tokens, bloqueie IP, alerte, congele cobrança. Revenda ou compartilhamento se detectam por comportamento, concorrência e cabeçalhos, mas não marque uso normal em vários dispositivos como abuso. E nunca use um pool para burlar controles do provedor; o capítulo 26 detalha.

## Dados e normas

Verifique residência entre região e provedor. Defina retenção de logs, corpos e faturas. Não guarde prompts crus por padrão; se guardar, mascare. TLS, criptografia em repouso e backups.

No negócio: veja se os termos permitem revenda, compartilhamento e acesso automático. Serviços públicos de IA generativa podem exigir registro, identidade, segurança de conteúdo e retenção. Faturas e reembolsos precisam bater com a cobrança; o contrato deve fixar uso de dados e responsabilidade.

## Lista antes do lançamento

- [ ] Hash de tokens, limites, expiração, revogação
- [ ] Criptografia de chaves upstream e máscara na UI
- [ ] Defesa SSRF e allowlist de URLs
- [ ] RBAC e logs de auditoria
- [ ] Sem chaves em claro nem prompts crus nos logs
- [ ] Moderação e mascaramento de PII
- [ ] Restauração de backup testada
- [ ] Scan de dependências e red team

## Para pensar

1. Desenhe o caminho após vazar um token e marque onde o gateway pode parar.
2. Se precisa aceitar URLs de imagem do usuário, como evita SSRF?

::: details Uma camada a mais: padrões seguros

Escolha fail-closed ou fail-open por função: auth e saldo fail-closed; métricas e cache podem fail-open. Separe APIs de admin e de dados ou ao menos a autenticação, e restrinja a origem do admin por IP. A chave mestre não fica junto do backup do banco e rotaciona com versões. Na cadeia de suprimentos: fixe dependências, escaneie imagens e limite permissões de plugins.
:::
