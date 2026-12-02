# 새 React 웹앱 시작 프로젝트

React와 Tailwind CSS로 웹앱을 만들고, GitHub에 올려 Cloudflare로 배포하는 프로젝트입니다.
기본 설정(코드 검사, 서식, 배포 설정)과 AI가 읽는 작업 지침·스킬이 들어 있습니다.

## 1. AI와 시작하기

[Node.js](https://nodejs.org/) LTS를 설치한 뒤, 이 폴더를 평소 쓰는 AI 도구(Claude, ChatGPT Codex, Antigravity 등)로 열고 다음처럼 요청하세요.

> project-start 스킬대로 설치와 개발 서버 준비를 도와줘.
> 화면이 뜨면 내가 만들고 싶은 앱 이야기를 시작하자.

완성한 뒤에는 이렇게 요청합니다.

> cloudflare-deploy 스킬대로 GitHub에 올리고 Cloudflare 배포까지 도와줘.

## 2. 직접 실행하기

```sh
npm install      # 처음 한 번
npm run dev      # 개발 서버. 출력된 주소를 브라우저에서 엽니다
npm run check    # 타입 검사 + 린트 + 서식 + 빌드. 올리기 전에 돌립니다
npm run format   # 서식 자동 정리
```

## 3. 폴더 구성

| 어디                                 | 무엇                                                              |
| ------------------------------------ | ----------------------------------------------------------------- |
| `src/App.tsx`                        | 첫 화면. 여기서부터 내 앱으로 바꿔 나갑니다                       |
| `src/index.css`                      | Tailwind CSS와 앱 전체의 색·글꼴                                  |
| `AGENTS.md`                          | AI가 읽는 작업 지침(CLAUDE.md · GEMINI.md는 이 파일을 가리킵니다) |
| `.agents/skills/`                    | AI가 작업별로 골라 읽는 스킬                                      |
| `wrangler.jsonc`                     | Cloudflare 배포 설정                                              |
| `.oxlintrc.json`, `.prettierrc.json` | 코드 검사와 서식 설정                                             |

## 4. 들어 있는 스킬

| 스킬                       | 언제                                   |
| -------------------------- | -------------------------------------- |
| project-start              | 설치 · 이름 정하기 · 개발 서버 준비    |
| brainstorming              | 만들 앱을 함께 기획할 때               |
| cloudflare-deploy          | GitHub에 올리고 Cloudflare로 배포할 때 |
| ui · text                  | 화면 구조와 문구를 다듬을 때           |
| redesign-existing-projects | 글꼴 · 색 · 간격을 다듬을 때           |
| principles-review          | 기능을 다 만든 뒤 코드를 검토할 때     |

## 5. Cloudflare에 배포할 때

`index.html` 하나짜리를 올릴 때와 순서가 같습니다. 저장소를 고르고 설정은 그대로 둔 채 [Deploy]를 누릅니다.
빌드는 `wrangler.jsonc`에 적어 둔 명령(`npm run build`)이 배포 때 알아서 돌아갑니다.
Project name은 `wrangler.jsonc`의 `name`과 같게 둡니다. 자세한 순서는 `.agents/skills/cloudflare-deploy/SKILL.md`에 있습니다.

## 6. 알아 둘 것

- 이 프로젝트에는 서버가 없습니다. 저장은 그 브라우저 안에만 됩니다.
- GitHub에 올리면 Cloudflare가 바로 다시 배포합니다. 올리기 전에 `npm run check`를 돌리세요.
- API 키나 비밀번호를 코드에 넣지 마세요. 브라우저로 가는 코드는 누구나 볼 수 있습니다.
