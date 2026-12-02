---
name: project-start
description: 새 React 웹앱 프로젝트를 처음 열었을 때 쓴다. 설치, 프로젝트 이름 정하기, 개발 서버와 브라우저 미리보기 준비까지 한다.
---

# 프로젝트 시작

이미 끝낸 단계는 반복하지 않는다.

## 순서

1. **Node.js 확인.** `node -v`가 22 이상인지 본다. 없으면 [Node.js](https://nodejs.org/) LTS 설치를 안내하고 멈춘다.
2. **설치.** `npm install`을 실행한다. `node_modules`가 이미 있으면 건너뛴다.
3. **이름 정하기.** 선생님에게 앱 이름을 영문 소문자·숫자·하이픈으로 정하게 돕는다(예: `class-timer`). 이 이름을 세 곳에 똑같이 쓴다.
   - `package.json`의 `name`
   - `wrangler.jsonc`의 `name`
   - 나중에 만들 GitHub 저장소 이름과 Cloudflare 프로젝트 이름
   `wrangler.jsonc`의 이름과 Cloudflare 프로젝트 이름이 다르면 배포가 실패할 수 있다([Cloudflare 문서](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/)).
   `index.html`의 `<title>`은 한글 앱 이름으로 바꾼다.
4. **개발 서버.** `npm run dev`를 실행하고, 출력된 주소를 브라우저 미리보기(쓰는 AI 도구에 있으면 그것, 없으면 평소 브라우저)에서 연다.
5. **확인.** 화면에 「웹 서버가 정상적으로 실행되었습니다.」가 보이면 준비가 끝났다. 선생님에게 알리고, 만들고 싶은 앱 이야기를 시작한다([brainstorming](../brainstorming/SKILL.md)).

## 주의

- 개발 서버를 여러 개 띄우지 않는다. 이미 떠 있으면 그 주소를 쓴다.
- Git 저장소 만들기와 GitHub에 올리기는 여기서 하지 않는다. 앱의 첫 모습이 나온 뒤 [cloudflare-deploy](../cloudflare-deploy/SKILL.md)에서 한다.
