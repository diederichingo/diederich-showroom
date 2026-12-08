# v0.9.3 DRAFT — Websites room story on the big wall screen (branch v093-webstory, AP-29)

Not published, not merged. Based on main 04cd293 (live 0.9.2). Own notes file.

## What changed
- One big wall screen (5.0 x 3.75 m, 4:3 canvas 1280x960) replaces the small mock frame, the long banner and the small Aperto logo frame in the Websites room (logo comes later). The story plays on it; the table keeps only a small laptop that mirrors it.
- Old paper/board table story removed from the Websites room (js/stories3.js still has the code, unused).
- New js/rooms/web-story.js: screen painter + story (steps follow the voice via setTiming, like the Platform story). Real Plaza pictures in assets/story-web/*.jpg (captured from the live Plaza, lazy-loaded).
- Camera fits the whole screen for the viewport (portrait / landscape / desktop).
- Ending reworded by Tom (1efad8e): beats 7 and 8 now use "experience / immerse" (see Texts). Interim EN and PT voice regenerated for those two beats.
- Phone landscape framing (51f4ff0): in landscape the caption is a full-width band at the top, three lines for beats 7 and 8 in PT, and it covered the top edge and header of the big screen. In `path()` (js/rooms/web-story.js), for a phone held sideways only (landscape and short side < 600): the look point is raised (look offset -0.03 -> -0.105 of the view height), so the camera tilts up and the screen moves down below the caption; that offset no longer fades out during the end push-in; the end push-in is eased (0.78 -> none); and the camera is about 5% further back (3.0 -> 3.15) so the footer of the screen stays above the story buttons. Portrait and desktop framing unchanged.

## Texts (draft PT)

1. `web-step-1-customer`
   - EN: First I get to know the customer: what they want, and what the company should stand for.
   - PT: Primeiro conheço o cliente: o que quer, e o que a empresa deve representar.
2. `web-step-2-offer`
   - EN: What is it, and what is offered? A service, or a product.
   - PT: O que é, e o que se oferece? Um serviço, ou um produto.
3. `web-step-3-market`
   - EN: Then I find the market it is meant for.
   - PT: Depois identifico o mercado a que se destina.
4. `web-step-4-design`
   - EN: Now, on the computer, I design a website that fits all of this: the layout first, then the look.
   - PT: Agora, no computador, desenho um sítio web que encaixa em tudo isto: primeiro a estrutura, depois o aspeto.
5. `web-step-5-build`
   - EN: Then I build it, in close contact with the customer. Aperto Plaza grew like this, room by room.
   - PT: Depois construo-o, em contacto próximo com o cliente. O Aperto Plaza cresceu assim, divisão a divisão.
6. `web-step-6-deliver`
   - EN: And I deliver a perfect fit for what the customer needs: a website for the new century.
   - PT: E entrego à medida do que o cliente precisa: um sítio web para o novo século.
7. `web-step-7-years`
   - EN: For more than fifteen years I have carried one idea: a website should be something you experience, dive into, immerse yourself in. Now it is possible to make it happen.
   - PT: Há mais de quinze anos que tenho uma ideia: um sítio web deve ser algo que se vive, onde se mergulha, onde nos envolvemos por inteiro. Agora é possível torná-lo realidade.
8. `web-step-8-proof`
   - EN: Now it is possible to make a website that is not just a flat page, but a place you experience. Aperto Plaza is an example of this.
   - PT: Agora é possível fazer um sítio web que não é apenas uma página plana, mas um lugar que se vive. O Aperto Plaza é um exemplo disso.

## Checks (draft, 51f4ff0)
- Landscape phone, beats 7 and 8, EN and PT: the whole big screen, including its header, is below the caption (screens/v093web/fix/l3en_7_090.png, l3pt_7_090.png, l3en_8_090.png, l3pt_8_090.png). The screen is about 4-5% smaller than before.
- Portrait phone, beats 7 and 8, EN and PT: unchanged (screens/v093web/fix/pen_7_090.png, pen_8_090.png, ppt_7_090.png, ppt_8_090.png).
- Voice playback: EN 8/8 lines heard (/tmp/v-en.log), PT 8/8 lines heard, story ended at T 73.7 (/tmp/v-pt2.log).
- Regress: phone 34/34, worst draw calls 327 (budget 333); desktop 34/34, worst draw calls 711 (budget 737).
- nav-check: phone 68/68, desktop 68/68 (/tmp/v093web-nav-phone2.log, /tmp/v093web-nav-desk2.log). Earlier runs (/tmp/v093web-nav-phone.log, -desk.log) stopped with a boot timeout / closed browser after 65 and 66 passes while the machine was busy with other tests; no FAIL lines.
