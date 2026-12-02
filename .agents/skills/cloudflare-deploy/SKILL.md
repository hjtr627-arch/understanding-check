---
name: cloudflare-deploy
description: 앱을 GitHub에 올리고 Cloudflare로 배포할 때 쓴다. 첫 연결, 고친 뒤 다시 올리기, 배포가 실패했을 때의 확인을 다룬다.
---

# GitHub에 올리고 Cloudflare로 배포하기

GitHub CLI는 쓰지 않는다.
선생님이 GitHub Desktop을 쓰면 아래의 Git 명령 대신 GitHub Desktop의 버튼으로 안내한다: 처음 올릴 때는 [File] → [Add local repository] → [Publish repository], 고친 뒤에는 Summary를 적고 [Commit to main] → [Push origin].
**GitHub에 올리는 것(`git push`, [Push origin])은 곧 공개 배포다.** 올리기 전에 무엇이 바뀌는지 설명하고 선생님의 확인을 받는다.

## 올리기 전에 늘

1. `package.json`에 `check` 명령이 있으면 `npm run check`를 돌려 통과를 확인한다. 실패하면 고친 뒤에 올린다. Cloudflare도 같은 빌드를 돌리므로, 여기서 실패하면 배포도 실패한다. HTML 파일만 있는 프로젝트는 이 단계를 건너뛴다.
2. `git status`로 올라갈 파일을 본다. `node_modules`와 `dist`가 섞여 있으면 `.gitignore`를 확인한다.

## 처음 한 번: GitHub에 올리기

1. 선생님이 GitHub에서 빈 저장소를 만든다. 이름은 `wrangler.jsonc`가 있으면 그 `name`과 같게 하고, README 등은 넣지 않는다.
2. 터미널에서 차례로 실행한다. URL은 선생님의 저장소 주소다.

   ```sh
   git init -b main
   git add .
   git commit -m "처음 올림"
   git remote add origin https://github.com/<계정>/<저장소>.git
   git push -u origin main
   ```

3. 첫 push에서 브라우저 로그인 창이 뜨면 선생님이 직접 로그인한다. AI가 비밀번호나 토큰을 받아 적지 않는다.

## 처음 한 번: Cloudflare에 잇기

선생님이 [Cloudflare 대시보드](https://dash.cloudflare.com/)에서 직접 누른다. AI는 순서를 안내한다.

1. [Workers & Pages]에서 새 앱 만들기 → [Connect GitHub](처음 한 번, GitHub 계정을 연결하고 허용한다) 또는 [Continue with GitHub] → 저장소를 고르고 [Next].
2. 「Set up your application」에서
   - Project name: `wrangler.jsonc`가 있으면 그 `name`과 같게 둔다.
   - Build command: 비워 둔다. `wrangler.jsonc`에 `build.command`가 있으면 배포 때 알아서 빌드한다. HTML 파일만 있는 프로젝트는 빌드가 없다.
   - Deploy command: `npx wrangler deploy` 그대로 둔다.
3. [Deploy]를 누르고 Build 옆에 초록 표시가 뜰 때까지 기다린다.
4. [Domains] 탭에서 Production 줄의 스위치가 꺼져 있으면 켠다. 오른쪽 위 [Visit]으로 연다.

## 고친 뒤 다시 올리기

```sh
git add .
git commit -m "무엇을 고쳤는지"
git push
```

Cloudflare에서는 아무것도 누르지 않는다. 1분쯤 뒤에 주소를 새로 고쳐 바뀐 것을 확인한다.

## 배포가 실패하면

- Cloudflare의 [Deployments] 탭에서 실패한 Build를 열어 로그의 첫 오류를 읽는다. 추측하지 말고 로그를 근거로 고친다.
- 「The name in your Wrangler configuration file must match the name of your Worker」: `wrangler.jsonc`의 `name`을 Cloudflare 프로젝트 이름과 같게 고친다.
- 빌드 오류: 내 컴퓨터에서 `npm run check`가 통과하는지 먼저 본다.
- 주소가 열리지 않음: [Domains] 탭의 스위치를 확인한다.

참고: [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [정적 파일 배포와 SPA 설정](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/).
