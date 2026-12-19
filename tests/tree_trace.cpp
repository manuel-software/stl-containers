// Applies insert/erase operations from stdin to ft::Tree<int> and prints the
// tree after each one in a compact form, then checks the red-black rules:
//   i 5        insert 5
//   e 5        erase 5
// Output per operation:  <op> <value> | <pre-order of value+colour> | ok|<broken rule>
// e.g.  i 3 | 2B(1R,3R) | ok
// The browser tree (web/src/tree.ts) replays the same operations; its output
// must match this program's, line for line (tests/trace/*.out).
#include <iostream>
#include <sstream>
#include <string>
#include "tree/Tree.hpp"

typedef ft::Tree<int>		tree_t;
typedef ft::Node<int> *		node_t;

static node_t	g_nil;

static void	show( std::ostream & o, node_t n ) {
	if (!n || n == g_nil) { o << "."; return; }
	o << n->data << (n->color == BLACK ? "B" : "R");
	bool	l = n->left && n->left != g_nil, r = n->right && n->right != g_nil;
	if (l || r) {
		o << "(";
		show(o, n->left);
		o << ",";
		show(o, n->right);
		o << ")";
	}
}

// Returns the black height, or -1 after writing the first broken rule.
static int	check( node_t n, node_t parent, std::string & broken ) {
	if (!n || n == g_nil) return 1;
	if (n->parent != parent && broken.empty()) broken = "parent link";
	if (n->color == RED && parent && parent->color == RED && broken.empty()) {
		std::ostringstream s; s << "red " << n->data << " under red " << parent->data; broken = s.str();
	}
	if (n->left && n->left != g_nil && !(n->left->data < n->data) && broken.empty()) broken = "order";
	if (n->right && n->right != g_nil && n->right->data < n->data && broken.empty()) broken = "order";
	int	l = check(n->left, n, broken), r = check(n->right, n, broken);
	if (l < 0 || r < 0) return -1;
	if (l != r) {
		if (broken.empty()) { std::ostringstream s; s << "black height " << l << " vs " << r << " under " << n->data; broken = s.str(); }
		return -1;
	}
	return l + (n->color == BLACK ? 1 : 0);
}

int	main( void ) {
	tree_t		tree;
	std::string	line;
	g_nil = tree.end().base();
	while (std::getline(std::cin, line)) {
		std::istringstream	in(line);
		char	op;
		int		v;
		if (!(in >> op >> v)) continue;
		if (op == 'i') tree.insert(v);
		else if (op == 'e') tree.erase(v);
		else continue;
		node_t	root = tree.root().base();
		std::string	broken;
		if (root && root != g_nil && root->color != BLACK) broken = "red root";
		check(root, NULL, broken);
		std::cout << op << " " << v << " | ";
		show(std::cout, root);
		std::cout << " | " << (broken.empty() ? "ok" : broken) << " | size " << tree.size() << std::endl;
	}
	return 0;
}
