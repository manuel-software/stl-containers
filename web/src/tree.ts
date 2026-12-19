// The red-black tree of inc/tree/Tree.hpp, ported line for line to TypeScript
// so the playground shows what the C++ does. Same sentinel nil node, same
// insert walk (a key that is already there is refused), same fix-ups, same node swap on erase.
// tests/trace/*.out (recorded from the C++ by tests/tree_trace.cpp) must equal
// trace() of the same operations; the Playwright tests check that.

export type Color = "R" | "B";
export interface Node { data: number; color: Color; left: Node; right: Node; parent: Node | null; id: number }
export type Step =
  | { kind: "insert"; key: number }
  | { kind: "erase"; key: number }
  | { kind: "swap"; a: number; b: number }
  | { kind: "rotate"; dir: "left" | "right"; at: number }
  | { kind: "color"; key: number; to: Color }
  | { kind: "missing"; key: number };

let ids = 0;

export class Tree {
  readonly nil: Node;
  root: Node | null = null;
  size = 0;
  steps: Step[] = [];
  /** Called after every structural change, for animation. */
  onStep: ((s: Step) => void) | null = null;

  constructor() {
    const nil = { data: 0, color: "B", left: null, right: null, parent: null, id: -1 } as unknown as Node;
    this.nil = nil;
  }

  private log(s: Step) { this.steps.push(s); this.onStep?.(s); }
  private paint(n: Node, c: Color) { if (n !== this.nil && n.color !== c) this.log({ kind: "color", key: n.data, to: c }); n.color = c; }

  private isBlack(n: Node | null) { return !n || n.color === "B"; }
  private isRed(n: Node | null) { return !this.isBlack(n); }
  private isLeftChild(n: Node) { return n.parent!.left === n; }
  private isRightChild(n: Node) { return !this.isLeftChild(n); }
  private isLeaf(n: Node | null) { return !!n && n.left === null; } // only nil has no children pointers
  leftmost(n: Node | null): Node | null { if (!n) return null; while (!this.isLeaf(n.left)) n = n.left; return n; }
  rightmost(n: Node | null): Node | null { if (!n) return null; while (!this.isLeaf(n.right)) n = n.right; return n; }

  find(key: number): Node | null {
    let n = this.root;
    while (n && n !== this.nil) {
      if (!(key < n.data) && !(n.data < key)) return n;
      n = !(key < n.data) ? n.right : n.left;
    }
    return null;
  }

  /** Like Tree::insert: refuses a key that is already there. */
  insert(key: number): boolean {
    if (this.find(key)) { this.log({ kind: "missing", key }); return false; }
    const node: Node = { data: key, color: "R", left: this.nil, right: this.nil, parent: null, id: ids++ };
    this.log({ kind: "insert", key });
    for (let tmp = this.root; tmp && tmp !== this.nil; ) {
      node.parent = tmp;
      tmp = !(node.data < tmp.data) ? tmp.right : tmp.left;
    }
    if (!node.parent) this.root = node;
    else if (!(node.data < node.parent.data)) node.parent.right = node;
    else node.parent.left = node;
    this.insertFixup(node);
    this.size++;
    this.nil.parent = this.rightmost(this.root);
    return true;
  }

  private insertFixup(node: Node) {
    while (node !== this.root) {
      if (this.isBlack(node.parent)) break;
      let parent = node.parent!;
      const grandpa = parent.parent!;
      if (this.isLeftChild(parent)) {
        const uncle = grandpa.right;
        if (this.isBlack(uncle)) {
          if (this.isRightChild(node)) { this.rotateLeft(parent); parent = node; }
          this.rotateRight(grandpa);
          this.paint(parent, "B");
          this.paint(grandpa, "R");
          break; // the rotated subtree has a black top
        } else {
          node = grandpa;
          this.paint(uncle, "B");
          this.paint(parent, "B");
          this.paint(grandpa, "R");
        }
      } else {
        const uncle = grandpa.left;
        if (this.isBlack(uncle)) {
          if (this.isLeftChild(node)) { this.rotateRight(parent); parent = node; }
          this.rotateLeft(grandpa);
          this.paint(parent, "B");
          this.paint(grandpa, "R");
          break; // the rotated subtree has a black top
        } else {
          node = grandpa;
          this.paint(uncle, "B");
          this.paint(parent, "B");
          this.paint(grandpa, "R");
        }
      }
    }
    this.paint(this.root!, "B");
  }

  erase(key: number): boolean {
    const node = this.find(key);
    if (!node) { this.log({ kind: "missing", key }); return false; }
    this.log({ kind: "erase", key });
    if (node.left !== this.nil && node.right !== this.nil) {
      const successor = this.leftmost(node.right)!;
      this.log({ kind: "swap", a: node.data, b: successor.data });
      this.nodesSwap(node, successor);
    }
    const child = node.left === this.nil ? node.right : node.left;
    const parent = node.parent;
    if (!parent) this.root = child === this.nil ? null : child;
    else if (parent.left === node) parent.left = child;
    else parent.right = child;
    if (child !== this.nil) child.parent = parent;
    if (node.color === "B" && this.root) this.eraseFixup(child, parent!);
    this.nil.parent = this.root ? this.rightmost(this.root) : null;
    this.size--;
    return true;
  }

  // Like Tree::erase_fixup: `node` carries an extra black and may be the nil
  // sentinel, so its position is always taken from `parent`.
  private eraseFixup(node: Node, parent: Node) {
    while (node !== this.root && this.isBlack(node)) {
      if (node === parent.left) {
        let sibling = parent.right;
        if (this.isRed(sibling)) {
          this.paint(sibling, "B");
          this.paint(parent, "R");
          this.rotateLeft(parent);
          sibling = parent.right;
        }
        if (this.isBlack(sibling.left) && this.isBlack(sibling.right)) {
          this.paint(sibling, "R");
          node = parent;
          parent = node.parent!;
        } else {
          if (this.isBlack(sibling.right)) {
            this.paint(sibling.left, "B");
            this.paint(sibling, "R");
            this.rotateRight(sibling);
            sibling = parent.right;
          }
          this.paint(sibling, parent.color);
          this.paint(parent, "B");
          this.paint(sibling.right, "B");
          this.rotateLeft(parent);
          node = this.root!;
        }
      } else {
        let sibling = parent.left;
        if (this.isRed(sibling)) {
          this.paint(sibling, "B");
          this.paint(parent, "R");
          this.rotateRight(parent);
          sibling = parent.left;
        }
        if (this.isBlack(sibling.left) && this.isBlack(sibling.right)) {
          this.paint(sibling, "R");
          node = parent;
          parent = node.parent!;
        } else {
          if (this.isBlack(sibling.left)) {
            this.paint(sibling.right, "B");
            this.paint(sibling, "R");
            this.rotateLeft(sibling);
            sibling = parent.left;
          }
          this.paint(sibling, parent.color);
          this.paint(parent, "B");
          this.paint(sibling.left, "B");
          this.rotateRight(parent);
          node = this.root!;
        }
      }
    }
    if (node && node !== this.nil) this.paint(node, "B");
  }

  // Moves the nodes (not the values), like Tree::nodes_swap, so other
  // iterators stay valid.
  private nodesSwap(first: Node, second: Node) {
    const nil = this.nil;
    const isLeftFirst = !!first.parent && this.isLeftChild(first);
    const isLeftSecond = !!second.parent && this.isLeftChild(second);
    const direct = second.parent === first;
    const tParent = first.parent, tLeft = first.left, tRight = first.right, tColor = first.color;
    first.color = second.color;
    first.left = second.left;
    first.right = second.right;
    if (first.left !== nil) first.left.parent = first;
    if (first.right !== nil) first.right.parent = first;
    if (direct) first.parent = second;
    else {
      first.parent = second.parent;
      if (!second.parent) this.root = first;
      else if (isLeftSecond) second.parent.left = first;
      else second.parent.right = first;
    }
    second.color = tColor;
    second.parent = tParent;
    if (!tParent) this.root = second;
    else if (isLeftFirst) tParent.left = second;
    else tParent.right = second;
    if (direct) {
      if (isLeftSecond) { second.right = tRight; second.left = first; }
      else { second.right = first; second.left = tLeft; }
    } else { second.left = tLeft; second.right = tRight; }
    if (second.left !== nil) second.left.parent = second;
    if (second.right !== nil) second.right.parent = second;
  }

  private rotateRight(node: Node) {
    const left = node.left;
    this.log({ kind: "rotate", dir: "right", at: node.data });
    node.left = left.right;
    if (left !== this.nil) {
      left.parent = node.parent;
      if (left.right !== this.nil) left.right.parent = node;
      left.right = node;
    }
    if (!node.parent) this.root = left;
    else if (node === node.parent.right) node.parent.right = left;
    else node.parent.left = left;
    node.parent = left;
  }

  private rotateLeft(node: Node) {
    const right = node.right;
    this.log({ kind: "rotate", dir: "left", at: node.data });
    node.right = right.left;
    if (right !== this.nil) {
      right.parent = node.parent;
      if (right.left !== this.nil) right.left.parent = node;
      right.left = node;
    }
    if (!node.parent) this.root = right;
    else if (node === node.parent.left) node.parent.left = right;
    else node.parent.right = right;
    node.parent = right;
  }

  // ---- inspection, same format as tests/tree_trace.cpp ----
  show(n: Node | null = this.root): string {
    if (!n || n === this.nil) return ".";
    const l = n.left && n.left !== this.nil, r = n.right && n.right !== this.nil;
    return `${n.data}${n.color}` + (l || r ? `(${this.show(n.left)},${this.show(n.right)})` : "");
  }

  /** The first broken red-black rule, or "ok". */
  check(): string {
    let broken = "";
    const root = this.root;
    if (root && root !== this.nil && root.color !== "B") broken = "red root";
    const walk = (n: Node | null, parent: Node | null): number => {
      if (!n || n === this.nil) return 1;
      if (n.parent !== parent && !broken) broken = "parent link";
      if (n.color === "R" && parent && parent.color === "R" && !broken) broken = `red ${n.data} under red ${parent.data}`;
      if (n.left && n.left !== this.nil && n.data < n.left.data && !broken) broken = "order";
      if (n.right && n.right !== this.nil && n.right.data < n.data && !broken) broken = "order";
      const l = walk(n.left, n), r = walk(n.right, n);
      if (l < 0 || r < 0) return -1;
      if (l !== r) { if (!broken) broken = `black height ${l} vs ${r} under ${n.data}`; return -1; }
      return l + (n.color === "B" ? 1 : 0);
    };
    walk(root, null);
    return broken || "ok";
  }

  height(n: Node | null = this.root): number {
    if (!n || n === this.nil) return 0;
    return 1 + Math.max(this.height(n.left), this.height(n.right));
  }

  blackHeight(): number {
    let h = 0;
    for (let n = this.root; n && n !== this.nil; n = n.left) if (n.color === "B") h++;
    return h;
  }

  /** In-order keys. */
  keys(): number[] {
    const out: number[] = [];
    const walk = (n: Node | null) => { if (!n || n === this.nil) return; walk(n.left); out.push(n.data); walk(n.right); };
    walk(this.root);
    return out;
  }
}

/** Replays "i N" / "e N" lines like tests/tree_trace.cpp and returns its output. */
export function trace(ops: string): string {
  const t = new Tree();
  const out: string[] = [];
  for (const line of ops.split("\n")) {
    const m = line.trim().match(/^([ie])\s+(-?\d+)/);
    if (!m) continue;
    const v = Number(m[2]);
    if (m[1] === "i") t.insert(v); else t.erase(v);
    out.push(`${m[1]} ${v} | ${t.show()} | ${t.check()} | size ${t.size}`);
  }
  return out.map((l) => l + "\n").join("");
}
