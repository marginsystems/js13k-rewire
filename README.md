![thumbnail](./screenshots/rewire-screen-big.png)
# js13k-rewire
A puzzle game for the js13kGames 2018 Development Competition (https://js13kgames.com/). 

Bring the system back online by rewiring the power nodes.

This game is written in typescript.

You can play the game here: https://js13kgames.com/entries/re-wire


## Build
```
$ npm install
$ npm run BUILD
```



## Open Web Arcade build

This fork is the source of the hosted copy at https://openwebarcade.com/games/re-wire. The game is unchanged. The static build is `tsc` plus `src/index.html` copied next to `dist/app.js`; every path is relative.

```
$ npm install
$ npx tsc --types ""
$ cp src/index.html LICENSE dist/
```

Original game by Jan Mankopf (https://github.com/jmankopf/js13k-rewire), MIT licence.
