# stl-containers

`vector`, `stack`, `map` and `set` rewritten in C++98, header-only, with the map and set on a hand-written red-black tree. Personal learning project.

- **Docs:** https://mlrcbsousa.github.io/stl-containers/
- **Tree playground:** https://mlrcbsousa.github.io/stl-containers/demo/ (insert and erase keys, watch each rotation)

## Quick start

```bash
make            # containers_ft (ft::) and containers_stl (std::), same sources
make test       # ft vs std output, speed, red-black rules, under ASan and UBSan
make docs       # docs site in site/, playground at /demo/
make help       # every target
```

## How it is checked

- The test programs in `src/` run every member function on `ft::` and on `std::`; the outputs must match.
- `tests/tree_trace.cpp` replays insert and erase sequences (`tests/*.ops`) and checks the four red-black rules after each step, against recorded traces in `tests/trace/`.
- The browser playground is a TypeScript port of the tree; Playwright replays the same sequences and requires identical traces.

See [Testing](https://mlrcbsousa.github.io/stl-containers/testing/) and [Development](https://mlrcbsousa.github.io/stl-containers/development/).

## AI usage

An AI assistant helped write the docs site, the browser tree playground and its tests, and some of the explanations; the container code and the C++ tests are my own.
