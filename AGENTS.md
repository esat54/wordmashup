# AGENTS.md

AI ajanları (Claude, Codex vb.) bu depoda çalışırken aşağıdaki kurallara uymak zorundadır.

## Branch kuralları

- Depoda yalnızca `main` branch'i kullanılır. Yeni branch oluşturulmaz.
- Kullanıcı commit, push veya GitHub'a gönderme istediğinde işlem doğrudan `main` branch'ine yapılır.
- Feature branch, PR branch veya geçici branch açılmaz.

## Kod kuralları

- AI tarafından yazılan veya düzenlenen kodlara asla yorum satırı eklenmez (`//`, `/* */`, JSX `{/* */}`, JSDoc, `#` dahil).

## Diğer

- Proje mimarisi, komutlar ve geliştirme kuralları için `CLAUDE.md` dosyasına bakın.
