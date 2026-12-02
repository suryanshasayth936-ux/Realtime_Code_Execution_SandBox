import type { Difficulty, LanguageId } from "@codesync/shared";

export interface SeedProblem {
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  description: string;
  constraints: string;
  editorial: string;
  hints: string[];
  starterCode: Record<LanguageId, string>;
  testCases: {
    input: string;
    expectedOutput: string;
    isHidden: boolean;
    explanation?: string;
  }[];
}

export const SEED_PROBLEMS: SeedProblem[] = [
  {
    slug: "two-sum",
    title: "1. Two Sum",
    difficulty: "EASY",
    tags: ["Arrays", "Hash Map"],
    description: `Given an array of integers \`nums\` and an integer \`target\`, return **indices** of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice. Return the indices in ascending order as a JSON array \`[i,j]\`.

### Target Complexity
- Aim for $O(N)$ time complexity and $O(N)$ auxiliary space instead of the brute-force $O(N^2)$ pair scan.

### Input Format
- Line 1: JSON array of integers \`nums\`
- Line 2: Integer \`target\``,
    constraints: `- $2 \\le \\text{nums.length} \\le 10^4$
- $-10^9 \\le \\text{nums}[i] \\le 10^9$
- $-10^9 \\le \\text{target} \\le 10^9$
- Only one valid answer exists.`,
    editorial: `Use a hash map storing \`value -> index\` as you iterate through \`nums\`. For each \`nums[i]\`, check if \`target - nums[i]\` already exists in the map. If so, return \`[seen[complement], i]\` in $O(N)$ time.

\`\`\`python
def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []
\`\`\``,
    hints: [
      "A brute-force nested loop checks all pairs in O(N^2) time. Can you trade space for time?",
      "As you scan each element x, you need to know if (target - x) has already appeared.",
      "Store each seen number's index in a hash map / dictionary for O(1) lookup.",
    ],
    starterCode: {
      python: `import json, sys

def two_sum(nums: list[int], target: int) -> list[int]:
    # TODO: Implement O(N) hash map solution
    return []

if __name__ == "__main__":
    lines = sys.stdin.read().strip().splitlines()
    nums = json.loads(lines[0])
    target = int(lines[1])
    print(json.dumps(two_sum(nums, target), separators=(",", ":")))
`,
      cpp: `#include <iostream>
#include <vector>
#include <unordered_map>
#include <string>
#include <sstream>
using namespace std;

vector<int> twoSum(const vector<int>& nums, int target) {
    // TODO: Implement O(N) hash map solution
    return {};
}

int main() {
    string line1, line2;
    getline(cin, line1);
    getline(cin, line2);
    vector<int> nums;
    string cleaned;
    for (char c : line1) if (c != '[' && c != ']') cleaned += (c == ',' ? ' ' : c);
    stringstream ss(cleaned);
    int v;
    while (ss >> v) nums.push_back(v);
    int target = stoi(line2);
    auto ans = twoSum(nums, target);
    if (ans.size() >= 2) cout << "[" << ans[0] << "," << ans[1] << "]\\n";
    else cout << "[]\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static int[] twoSum(int[] nums, int target) {
        // TODO: Implement O(N) hash map solution
        return new int[]{};
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String l1 = br.readLine().trim().replaceAll("[\\\\[\\\\]\\\\s]", "");
        int target = Integer.parseInt(br.readLine().trim());
        String[] parts = l1.isEmpty() ? new String[0] : l1.split(",");
        int[] nums = new int[parts.length];
        for (int i = 0; i < parts.length; i++) nums[i] = Integer.parseInt(parts[i]);
        int[] res = twoSum(nums, target);
        System.out.println(res.length >= 2 ? "[" + res[0] + "," + res[1] + "]" : "[]");
    }
}
`,
      javascript: `const fs = require("fs");

function twoSum(nums, target) {
  // TODO: Implement O(N) hash map solution
  return [];
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
const nums = JSON.parse(lines[0]);
const target = Number(lines[1]);
console.log(JSON.stringify(twoSum(nums, target)));
`,
      typescript: `import * as fs from "fs";

function twoSum(nums: number[], target: number): number[] {
  // TODO: Implement O(N) hash map solution
  return [];
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
const nums: number[] = JSON.parse(lines[0]);
const target: number = Number(lines[1]);
console.log(JSON.stringify(twoSum(nums, target)));
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func twoSum(nums []int, target int) []int {
	// TODO: Implement O(N) hash map solution
	return []int{}
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	var nums []int
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &nums)
	scanner.Scan()
	target, _ := strconv.Atoi(strings.TrimSpace(scanner.Text()))
	res, _ := json.Marshal(twoSum(nums, target))
	fmt.Println(string(res))
}
`,
    },
    testCases: [
      { input: "[2,7,11,15]\n9", expectedOutput: "[0,1]", isHidden: false, explanation: "nums[0] + nums[1] = 2 + 7 = 9" },
      { input: "[3,2,4]\n6", expectedOutput: "[1,2]", isHidden: false, explanation: "nums[1] + nums[2] = 2 + 4 = 6" },
      { input: "[3,3]\n6", expectedOutput: "[0,1]", isHidden: true },
      { input: "[-3,4,3,90]\n0", expectedOutput: "[0,2]", isHidden: true },
      { input: "[1,5,8,12,20]\n28", expectedOutput: "[2,4]", isHidden: true },
    ],
  },
  {
    slug: "valid-parentheses",
    title: "2. Valid Parentheses",
    difficulty: "EASY",
    tags: ["Stack", "Strings"],
    description: `Given a string \`s\` containing just the characters \`(\`, \`)\`, \`{\`, \`}\`, \`[\`, and \`]\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

Print \`true\` or \`false\`.`,
    constraints: `- $1 \\le s.\\text{length} \\le 10^4$
- $s$ consists of parentheses only \`()[]{}\`.`,
    editorial: `Push opening brackets onto a stack. When encountering a closing bracket, verify the stack is non-empty and the top matches the corresponding opening bracket. At the end, the stack must be empty. Time: $O(N)$, Space: $O(N)$.`,
    hints: [
      "Think LIFO: the most recently opened bracket must be closed first.",
      "Maintain a stack of opening brackets and a map from closing to opening brackets.",
    ],
    starterCode: {
      python: `import sys

def is_valid(s: str) -> bool:
    # TODO: Implement stack validation
    return False

if __name__ == "__main__":
    s = sys.stdin.read().strip()
    print("true" if is_valid(s) else "false")
`,
      cpp: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

bool isValid(const string& s) {
    // TODO: Implement stack validation
    return false;
}

int main() {
    string s;
    getline(cin, s);
    cout << (isValid(s) ? "true" : "false") << "\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static boolean isValid(String s) {
        // TODO: Implement stack validation
        return false;
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine();
        System.out.println(isValid(s == null ? "" : s.trim()) ? "true" : "false");
    }
}
`,
      javascript: `const fs = require("fs");

function isValid(s) {
  // TODO: Implement stack validation
  return false;
}

const s = fs.readFileSync(0, "utf8").trim();
console.log(isValid(s) ? "true" : "false");
`,
      typescript: `import * as fs from "fs";

function isValid(s: string): boolean {
  // TODO: Implement stack validation
  return false;
}

const s = fs.readFileSync(0, "utf8").trim();
console.log(isValid(s) ? "true" : "false");
`,
      go: `package main

import (
	"bufio"
	"fmt"
	"os"
	"strings"
)

func isValid(s string) bool {
	// TODO: Implement stack validation
	return false
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	fmt.Println(isValid(strings.TrimSpace(scanner.Text())))
}
`,
    },
    testCases: [
      { input: "()", expectedOutput: "true", isHidden: false },
      { input: "()[]{}", expectedOutput: "true", isHidden: false },
      { input: "(]", expectedOutput: "false", isHidden: false },
      { input: "([)]", expectedOutput: "false", isHidden: true },
      { input: "{[()()]}", expectedOutput: "true", isHidden: true },
    ],
  },
  {
    slug: "merge-intervals",
    title: "3. Merge Intervals",
    difficulty: "MEDIUM",
    tags: ["Arrays", "Sorting", "Intervals"],
    description: `Given an array of \`intervals\` where \`intervals[i] = [start_i, end_i]\`, merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.

### Complexity Target
- Sorting dominates in $O(N \\log N)$ time; merging takes $O(N)$ linear pass.

### Input / Output
- Input: JSON 2D array \`[[1,3],[2,6],[8,10],[15,18]]\`
- Output: JSON 2D array \`[[1,6],[8,10],[15,18]]\``,
    constraints: `- $1 \\le \\text{intervals.length} \\le 10^4$
- $\\text{intervals}[i].\\text{length} == 2$
- $0 \\le \\text{start}_i \\le \\text{end}_i \\le 10^4$`,
    editorial: `Sort intervals by \`start\`. Maintain a \`merged\` list: if \`merged\` is empty or \`merged[-1][1] < interval[0]\`, append; otherwise update \`merged[-1][1] = max(merged[-1][1], interval[1])\`.`,
    hints: [
      "What happens if you sort the intervals by their start time first?",
      "Two sorted intervals [a, b] and [c, d] overlap if and only if c <= b.",
    ],
    starterCode: {
      python: `import json, sys

def merge(intervals: list[list[int]]) -> list[list[int]]:
    # TODO: Sort and merge overlapping intervals
    return []

if __name__ == "__main__":
    intervals = json.loads(sys.stdin.read().strip())
    print(json.dumps(merge(intervals), separators=(",", ":")))
`,
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
#include <string>
#include <sstream>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>>& iv) {
    // TODO: Sort and merge overlapping intervals
    return {};
}

int main() {
    string s; getline(cin, s);
    string clean;
    for (char c : s) clean += (isdigit(c) || c == '-') ? c : ' ';
    stringstream ss(clean);
    vector<vector<int>> iv;
    int a, b;
    while (ss >> a >> b) iv.push_back({a, b});
    auto res = mergeIntervals(iv);
    cout << "[";
    for (size_t i = 0; i < res.size(); ++i) {
        if (i) cout << ",";
        cout << "[" << res[i][0] << "," << res[i][1] << "]";
    }
    cout << "]\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static int[][] merge(int[][] intervals) {
        // TODO: Sort and merge overlapping intervals
        return new int[0][0];
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine().trim().replaceAll("[^0-9,-]", "");
        String[] nums = s.isEmpty() ? new String[0] : s.split(",");
        int[][] iv = new int[nums.length / 2][2];
        for (int i = 0; i < iv.length; i++) {
            iv[i][0] = Integer.parseInt(nums[2 * i]);
            iv[i][1] = Integer.parseInt(nums[2 * i + 1]);
        }
        int[][] ans = merge(iv);
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < ans.length; i++) {
            if (i > 0) sb.append(",");
            sb.append("[").append(ans[i][0]).append(",").append(ans[i][1]).append("]");
        }
        sb.append("]");
        System.out.println(sb);
    }
}
`,
      javascript: `const fs = require("fs");

function merge(intervals) {
  // TODO: Sort and merge overlapping intervals
  return [];
}

const iv = JSON.parse(fs.readFileSync(0, "utf8").trim());
console.log(JSON.stringify(merge(iv)));
`,
      typescript: `import * as fs from "fs";

function merge(intervals: number[][]): number[][] {
  // TODO: Sort and merge overlapping intervals
  return [];
}

const iv: number[][] = JSON.parse(fs.readFileSync(0, "utf8").trim());
console.log(JSON.stringify(merge(iv)));
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strings"
)

func merge(intervals [][]int) [][]int {
	// TODO: Sort and merge overlapping intervals
	return [][]int{}
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	var iv [][]int
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &iv)
	out, _ := json.Marshal(merge(iv))
	fmt.Println(string(out))
}
`,
    },
    testCases: [
      { input: "[[1,3],[2,6],[8,10],[15,18]]", expectedOutput: "[[1,6],[8,10],[15,18]]", isHidden: false, explanation: "[1,3] and [2,6] overlap into [1,6]" },
      { input: "[[1,4],[4,5]]", expectedOutput: "[[1,5]]", isHidden: false, explanation: "Touching endpoints are considered overlapping" },
      { input: "[[4,7],[1,4]]", expectedOutput: "[[1,7]]", isHidden: true },
      { input: "[[1,10],[2,3],[4,5],[6,7]]", expectedOutput: "[[1,10]]", isHidden: true },
    ],
  },
  {
    slug: "longest-substring-without-repeating",
    title: "4. Longest Substring Without Repeating Characters",
    difficulty: "MEDIUM",
    tags: ["Sliding Window", "Strings", "Hash Map"],
    description: `Given a string \`s\`, find the **length** of the longest substring without repeating characters.

### Target Complexity
- $O(N)$ time using a sliding window with last-seen character positions and $O(\\min(N, \\Sigma))$ space.`,
    constraints: `- $0 \\le s.\\text{length} \\le 5 \\times 10^4$
- $s$ consists of English letters, digits, symbols and spaces.`,
    editorial: `Maintain a sliding window \`[left, right]\` and a map \`lastSeen[ch]\`. When \`ch\` is seen inside the current window (\`lastSeen[ch] >= left\`), advance \`left = lastSeen[ch] + 1\`. Update \`best = max(best, right - left + 1)\`.`,
    hints: [
      "Use two pointers forming a sliding window [left, right].",
      "If s[right] was seen at index idx >= left, jump left directly to idx + 1.",
    ],
    starterCode: {
      python: `import sys

def length_of_longest_substring(s: str) -> int:
    # TODO: Implement O(N) sliding window
    return 0

if __name__ == "__main__":
    s = sys.stdin.read().rstrip("\\r\\n")
    print(length_of_longest_substring(s))
`,
      cpp: `#include <iostream>
#include <string>
#include <vector>
using namespace std;

int lengthOfLongestSubstring(const string& s) {
    // TODO: Implement O(N) sliding window
    return 0;
}

int main() {
    string s;
    getline(cin, s);
    cout << lengthOfLongestSubstring(s) << "\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static int lengthOfLongestSubstring(String s) {
        // TODO: Implement O(N) sliding window
        return 0;
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine();
        System.out.println(lengthOfLongestSubstring(s == null ? "" : s));
    }
}
`,
      javascript: `const fs = require("fs");

function lengthOfLongestSubstring(s) {
  // TODO: Implement O(N) sliding window
  return 0;
}

const s = fs.readFileSync(0, "utf8").replace(/\\r?\\n$/, "");
console.log(lengthOfLongestSubstring(s));
`,
      typescript: `import * as fs from "fs";

function lengthOfLongestSubstring(s: string): number {
  // TODO: Implement O(N) sliding window
  return 0;
}

const s = fs.readFileSync(0, "utf8").replace(/\\r?\\n$/, "");
console.log(lengthOfLongestSubstring(s));
`,
      go: `package main

import (
	"bufio"
	"fmt"
	"os"
)

func lengthOfLongestSubstring(s string) int {
	// TODO: Implement O(N) sliding window
	return 0
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	fmt.Println(lengthOfLongestSubstring(scanner.Text()))
}
`,
    },
    testCases: [
      { input: "abcabcbb", expectedOutput: "3", isHidden: false, explanation: "The answer is 'abc', with length 3." },
      { input: "bbbbb", expectedOutput: "1", isHidden: false },
      { input: "pwwkew", expectedOutput: "3", isHidden: true },
      { input: "dvdf", expectedOutput: "3", isHidden: true },
    ],
  },
  {
    slug: "binary-tree-level-order",
    title: "5. Binary Tree Level Order Traversal",
    difficulty: "MEDIUM",
    tags: ["Trees", "BFS", "Queue"],
    description: `Given a binary tree represented in **level-order array** format (with \`null\` for missing nodes), return the level order traversal of its nodes' values (i.e., from left to right, level by level).

> Tip: Paste \`[3,9,20,null,null,15,7]\` into the **DSA Visualizer** tab to inspect the rendered tree!

### Input / Output
- Input: JSON array \`[3,9,20,null,null,15,7]\`
- Output: JSON 2D array \`[[3],[9,20],[15,7]]\``,
    constraints: `- The number of nodes in the tree is in the range $[0, 2000]$.
- $-1000 \\le \\text{Node.val} \\le 1000$`,
    editorial: `Reconstruct the binary tree from the level-order array using a queue, then perform Breadth-First Search (BFS) processing \`len(queue)\` nodes per level in $O(N)$ time and $O(N)$ space.`,
    hints: [
      "Use a FIFO queue initialized with the root node.",
      "At each step, capture the current queue size to group all nodes belonging to the same depth.",
    ],
    starterCode: {
      python: `import json, sys
from collections import deque

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def build_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    q = deque([root])
    i = 1
    while q and i < len(arr):
        node = q.popleft()
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root

def level_order(root: TreeNode | None) -> list[list[int]]:
    # TODO: Implement BFS level-order traversal
    return []

if __name__ == "__main__":
    arr = json.loads(sys.stdin.read().strip())
    print(json.dumps(level_order(build_tree(arr)), separators=(",", ":")))
`,
      cpp: `#include <iostream>
#include <vector>
#include <queue>
#include <string>
using namespace std;

struct TreeNode {
    int val;
    TreeNode *left = nullptr, *right = nullptr;
    TreeNode(int v) : val(v) {}
};

vector<vector<int>> levelOrder(TreeNode* root) {
    // TODO: Implement BFS level-order traversal
    return {};
}

int main() {
    string s; getline(cin, s);
    vector<pair<bool, int>> tokens;
    for (size_t i = 0; i < s.size(); ++i) {
        if (s[i] == 'n') { tokens.push_back({false, 0}); i += 3; }
        else if (isdigit(s[i]) || s[i] == '-') {
            int j = i; if (s[j] == '-') j++;
            while (j < (int)s.size() && isdigit(s[j])) j++;
            tokens.push_back({true, stoi(s.substr(i, j - i))});
            i = j - 1;
        }
    }
    TreeNode* root = nullptr;
    if (!tokens.empty() && tokens[0].first) {
        root = new TreeNode(tokens[0].second);
        queue<TreeNode*> q; q.push(root);
        size_t idx = 1;
        while (!q.empty() && idx < tokens.size()) {
            auto* cur = q.front(); q.pop();
            if (idx < tokens.size() && tokens[idx].first) { cur->left = new TreeNode(tokens[idx].second); q.push(cur->left); }
            idx++;
            if (idx < tokens.size() && tokens[idx].first) { cur->right = new TreeNode(tokens[idx].second); q.push(cur->right); }
            idx++;
        }
    }
    auto res = levelOrder(root);
    cout << "[";
    for (size_t i = 0; i < res.size(); ++i) {
        if (i) cout << ",";
        cout << "[";
        for (size_t j = 0; j < res[i].size(); ++j) {
            if (j) cout << ",";
            cout << res[i][j];
        }
        cout << "]";
    }
    cout << "]\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    static class TreeNode {
        int val; TreeNode left, right;
        TreeNode(int v) { val = v; }
    }

    public static List<List<Integer>> levelOrder(TreeNode root) {
        // TODO: Implement BFS level-order traversal
        return new ArrayList<>();
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String raw = br.readLine().trim();
        raw = raw.substring(1, raw.length() - 1).trim();
        TreeNode root = null;
        if (!raw.isEmpty()) {
            String[] parts = raw.split(",");
            if (!parts[0].trim().equals("null")) {
                root = new TreeNode(Integer.parseInt(parts[0].trim()));
                Queue<TreeNode> q = new ArrayDeque<>();
                q.offer(root);
                int idx = 1;
                while (!q.isEmpty() && idx < parts.length) {
                    TreeNode cur = q.poll();
                    if (idx < parts.length && !parts[idx].trim().equals("null")) {
                        cur.left = new TreeNode(Integer.parseInt(parts[idx].trim()));
                        q.offer(cur.left);
                    }
                    idx++;
                    if (idx < parts.length && !parts[idx].trim().equals("null")) {
                        cur.right = new TreeNode(Integer.parseInt(parts[idx].trim()));
                        q.offer(cur.right);
                    }
                    idx++;
                }
            }
        }
        System.out.println(levelOrder(root).toString().replace(" ", ""));
    }
}
`,
      javascript: `const fs = require("fs");

function buildTree(arr) {
  if (!arr.length || arr[0] === null) return null;
  const root = { val: arr[0], left: null, right: null };
  const q = [root];
  let i = 1;
  while (q.length && i < arr.length) {
    const node = q.shift();
    if (i < arr.length && arr[i] !== null) {
      node.left = { val: arr[i], left: null, right: null };
      q.push(node.left);
    }
    i++;
    if (i < arr.length && arr[i] !== null) {
      node.right = { val: arr[i], left: null, right: null };
      q.push(node.right);
    }
    i++;
  }
  return root;
}

function levelOrder(root) {
  // TODO: Implement BFS level-order traversal
  return [];
}

const arr = JSON.parse(fs.readFileSync(0, "utf8").trim());
console.log(JSON.stringify(levelOrder(buildTree(arr))));
`,
      typescript: `import * as fs from "fs";

interface TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

function buildTree(arr: (number | null)[]): TreeNode | null {
  if (!arr.length || arr[0] === null) return null;
  const root: TreeNode = { val: arr[0], left: null, right: null };
  const q: TreeNode[] = [root];
  let i = 1;
  while (q.length && i < arr.length) {
    const node = q.shift()!;
    if (i < arr.length && arr[i] !== null) {
      node.left = { val: arr[i]!, left: null, right: null };
      q.push(node.left);
    }
    i++;
    if (i < arr.length && arr[i] !== null) {
      node.right = { val: arr[i]!, left: null, right: null };
      q.push(node.right);
    }
    i++;
  }
  return root;
}

function levelOrder(root: TreeNode | null): number[][] {
  // TODO: Implement BFS level-order traversal
  return [];
}

const arr: (number | null)[] = JSON.parse(fs.readFileSync(0, "utf8").trim());
console.log(JSON.stringify(levelOrder(buildTree(arr))));
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strings"
)

type TreeNode struct {
	Val   int
	Left  *TreeNode
	Right *TreeNode
}

func buildTree(arr []*int) *TreeNode {
	if len(arr) == 0 || arr[0] == nil {
		return nil
	}
	root := &TreeNode{Val: *arr[0]}
	q := []*TreeNode{root}
	i := 1
	for len(q) > 0 && i < len(arr) {
		cur := q[0]
		q = q[1:]
		if i < len(arr) && arr[i] != nil {
			cur.Left = &TreeNode{Val: *arr[i]}
			q = append(q, cur.Left)
		}
		i++
		if i < len(arr) && arr[i] != nil {
			cur.Right = &TreeNode{Val: *arr[i]}
			q = append(q, cur.Right)
		}
		i++
	}
	return root
}

func levelOrder(root *TreeNode) [][]int {
	// TODO: Implement BFS level-order traversal
	return [][]int{}
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	var arr []*int
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &arr)
	out, _ := json.Marshal(levelOrder(buildTree(arr)))
	fmt.Println(string(out))
}
`,
    },
    testCases: [
      { input: "[3,9,20,null,null,15,7]", expectedOutput: "[[3],[9,20],[15,7]]", isHidden: false },
      { input: "[1]", expectedOutput: "[[1]]", isHidden: false },
      { input: "[]", expectedOutput: "[]", isHidden: true },
      { input: "[1,2,3,4,null,null,5]", expectedOutput: "[[1],[2,3],[4,5]]", isHidden: true },
    ],
  },
  {
    slug: "number-of-islands",
    title: "6. Number of Islands",
    difficulty: "MEDIUM",
    tags: ["Graphs", "DFS", "BFS", "Matrix"],
    description: `Given an $m \\times n$ 2D binary grid \`grid\` which represents a map of \`"1"\`s (land) and \`"0"\`s (water), return the number of islands.

An **island** is surrounded by water and is formed by connecting adjacent lands horizontally or vertically. You may assume all four edges of the grid are all surrounded by water.

### Complexity Target
- $O(M \\cdot N)$ time and $O(M \\cdot N)$ worst-case queue/recursion space.

### Input / Output
- Input: JSON 2D array of \`"1"\` / \`"0"\` strings
- Output: Integer count`,
    constraints: `- $m == \\text{grid.length}$, $n == \\text{grid}[i].\\text{length}$
- $1 \\le m, n \\le 300$
- $\\text{grid}[i][j]$ is \`'0'\` or \`'1'\`.`,
    editorial: `Iterate through every cell \`(r, c)\`. Whenever you encounter \`"1"\`, increment \`islands\` and flood-fill (DFS or BFS) all 4-directionally connected land cells to \`"0"\` so they aren't counted again.`,
    hints: [
      "Treat each '1' cell as a node in an undirected graph connected to its 4 orthogonal neighbors.",
      "Sink visited land cells by mutating '1' to '0' (or use a visited set) during DFS/BFS.",
    ],
    starterCode: {
      python: `import json, sys

def num_islands(grid: list[list[str]]) -> int:
    # TODO: Implement BFS/DFS flood fill
    return 0

if __name__ == "__main__":
    grid = json.loads(sys.stdin.read().strip())
    print(num_islands(grid))
`,
      cpp: `#include <iostream>
#include <vector>
#include <queue>
#include <string>
using namespace std;

int numIslands(vector<vector<char>>& grid) {
    // TODO: Implement BFS/DFS flood fill
    return 0;
}

int main() {
    string s; getline(cin, s);
    vector<vector<char>> grid;
    vector<char> row;
    int depth = 0;
    for (char ch : s) {
        if (ch == '[') { depth++; if (depth == 2) row.clear(); }
        else if (ch == ']') { if (depth == 2) grid.push_back(row); depth--; }
        else if (ch == '0' || ch == '1') row.push_back(ch);
    }
    cout << numIslands(grid) << "\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static int numIslands(char[][] grid) {
        // TODO: Implement BFS/DFS flood fill
        return 0;
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine().trim();
        List<char[]> rows = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        int depth = 0;
        for (char ch : s.toCharArray()) {
            if (ch == '[') { depth++; if (depth == 2) cur.setLength(0); }
            else if (ch == ']') { if (depth == 2) rows.add(cur.toString().toCharArray()); depth--; }
            else if (ch == '0' || ch == '1') cur.append(ch);
        }
        System.out.println(numIslands(rows.toArray(new char[0][])));
    }
}
`,
      javascript: `const fs = require("fs");

function numIslands(grid) {
  // TODO: Implement BFS/DFS flood fill
  return 0;
}

const grid = JSON.parse(fs.readFileSync(0, "utf8").trim());
console.log(numIslands(grid));
`,
      typescript: `import * as fs from "fs";

function numIslands(grid: string[][]): number {
  // TODO: Implement BFS/DFS flood fill
  return 0;
}

const grid: string[][] = JSON.parse(fs.readFileSync(0, "utf8").trim());
console.log(numIslands(grid));
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strings"
)

func numIslands(grid [][]string) int {
	// TODO: Implement BFS/DFS flood fill
	return 0
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	var grid [][]string
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &grid)
	fmt.Println(numIslands(grid))
}
`,
    },
    testCases: [
      { input: `[["1","1","1","1","0"],["1","1","0","1","0"],["1","1","0","0","0"],["0","0","0","0","0"]]`, expectedOutput: "1", isHidden: false },
      { input: `[["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]`, expectedOutput: "3", isHidden: false },
      { input: `[["0","0"],["0","0"]]`, expectedOutput: "0", isHidden: true },
      { input: `[["1","0","1"],["0","1","0"],["1","0","1"]]`, expectedOutput: "5", isHidden: true },
    ],
  },
  {
    slug: "coin-change",
    title: "7. Coin Change",
    difficulty: "MEDIUM",
    tags: ["Dynamic Programming", "BFS"],
    description: `You are given an integer array \`coins\` representing coins of different denominations and an integer \`amount\` representing a total amount of money.

Return the **fewest number of coins** that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return \`-1\`.

You may assume that you have an infinite number of each kind of coin.

### Complexity Target
- Bottom-up 1D DP in $O(\\text{amount} \\times |\\text{coins}|)$ time and $O(\\text{amount})$ space.`,
    constraints: `- $1 \\le \\text{coins.length} \\le 12$
- $1 \\le \\text{coins}[i] \\le 2^{31} - 1$
- $0 \\le \\text{amount} \\le 10^4$`,
    editorial: `Let \`dp[x]\` be the minimum coins to reach sum \`x\`. Initialize \`dp[0] = 0\` and \`dp[1..amount] = INF\`. For each \`x\` from \`1\` to \`amount\`, transition \`dp[x] = min(dp[x], 1 + dp[x - coin])\` for all \`coin <= x\`.`,
    hints: [
      "Greedy (always taking the largest coin) fails for cases like coins=[1,3,4], amount=6.",
      "Define dp[x] = minimum number of coins required to sum to x.",
    ],
    starterCode: {
      python: `import json, sys

def coin_change(coins: list[int], amount: int) -> int:
    # TODO: Implement 1D bottom-up DP
    return -1

if __name__ == "__main__":
    lines = sys.stdin.read().strip().splitlines()
    coins = json.loads(lines[0])
    amount = int(lines[1])
    print(coin_change(coins, amount))
`,
      cpp: `#include <iostream>
#include <vector>
#include <string>
#include <sstream>
using namespace std;

int coinChange(const vector<int>& coins, int amount) {
    // TODO: Implement 1D bottom-up DP
    return -1;
}

int main() {
    string l1, l2; getline(cin, l1); getline(cin, l2);
    string clean;
    for (char c : l1) clean += isdigit(c) ? c : ' ';
    stringstream ss(clean);
    vector<int> coins; int v;
    while (ss >> v) coins.push_back(v);
    cout << coinChange(coins, stoi(l2)) << "\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static int coinChange(int[] coins, int amount) {
        // TODO: Implement 1D bottom-up DP
        return -1;
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String l1 = br.readLine().trim().replaceAll("[\\\\[\\\\]\\\\s]", "");
        int amount = Integer.parseInt(br.readLine().trim());
        String[] parts = l1.isEmpty() ? new String[0] : l1.split(",");
        int[] coins = new int[parts.length];
        for (int i = 0; i < parts.length; i++) coins[i] = Integer.parseInt(parts[i]);
        System.out.println(coinChange(coins, amount));
    }
}
`,
      javascript: `const fs = require("fs");

function coinChange(coins, amount) {
  // TODO: Implement 1D bottom-up DP
  return -1;
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
console.log(coinChange(JSON.parse(lines[0]), Number(lines[1])));
`,
      typescript: `import * as fs from "fs";

function coinChange(coins: number[], amount: number): number {
  // TODO: Implement 1D bottom-up DP
  return -1;
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
console.log(coinChange(JSON.parse(lines[0]), Number(lines[1])));
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func coinChange(coins []int, amount int) int {
	// TODO: Implement 1D bottom-up DP
	return -1
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	var coins []int
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &coins)
	scanner.Scan()
	amount, _ := strconv.Atoi(strings.TrimSpace(scanner.Text()))
	fmt.Println(coinChange(coins, amount))
}
`,
    },
    testCases: [
      { input: "[1,2,5]\n11", expectedOutput: "3", isHidden: false, explanation: "11 = 5 + 5 + 1" },
      { input: "[2]\n3", expectedOutput: "-1", isHidden: false },
      { input: "[1]\n0", expectedOutput: "0", isHidden: true },
      { input: "[1,3,4]\n6", expectedOutput: "2", isHidden: true },
    ],
  },
  {
    slug: "course-schedule",
    title: "8. Course Schedule",
    difficulty: "MEDIUM",
    tags: ["Graphs", "Topological Sort", "BFS"],
    description: `There are a total of \`numCourses\` courses you have to take, labeled from \`0\` to \`numCourses - 1\`. You are given an array \`prerequisites\` where \`prerequisites[i] = [a_i, b_i]\` indicates that you **must** take course \`b_i\` first if you want to take course \`a_i\`.

Return \`true\` if you can finish all courses, or \`false\` otherwise.

### Complexity Target
- Kahn's topological sort in $O(V + E)$ time and $O(V + E)$ space.`,
    constraints: `- $1 \\le \\text{numCourses} \\le 2000$
- $0 \\le \\text{prerequisites.length} \\le 5000$
- All pairs \`prerequisites[i]\` are unique.`,
    editorial: `Build a directed graph \`b -> a\` with in-degree counts. Enqueue all nodes with \`indegree == 0\` and run Kahn's BFS. If the count of visited nodes equals \`numCourses\`, there is no cycle and all courses can be completed.`,
    hints: [
      "This reduces to cycle detection in a directed graph.",
      "Track each node's in-degree; repeatedly remove 0-indegree nodes and decrement neighbors.",
    ],
    starterCode: {
      python: `import json, sys

def can_finish(num_courses: int, prerequisites: list[list[int]]) -> bool:
    # TODO: Implement topological sort / cycle detection
    return False

if __name__ == "__main__":
    lines = sys.stdin.read().strip().splitlines()
    n = int(lines[0])
    prereqs = json.loads(lines[1])
    print("true" if can_finish(n, prereqs) else "false")
`,
      cpp: `#include <iostream>
#include <vector>
#include <queue>
#include <string>
#include <sstream>
using namespace std;

bool canFinish(int n, const vector<pair<int,int>>& prereqs) {
    // TODO: Implement topological sort / cycle detection
    return false;
}

int main() {
    string l1, l2; getline(cin, l1); getline(cin, l2);
    int n = stoi(l1);
    string clean;
    for (char c : l2) clean += isdigit(c) ? c : ' ';
    stringstream ss(clean);
    vector<pair<int,int>> p; int a, b;
    while (ss >> a >> b) p.push_back({a, b});
    cout << (canFinish(n, p) ? "true" : "false") << "\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static boolean canFinish(int n, int[][] prereqs) {
        // TODO: Implement topological sort / cycle detection
        return false;
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        String s = br.readLine().trim().replaceAll("[^0-9,]", "");
        String[] nums = s.isEmpty() ? new String[0] : s.split(",");
        int[][] p = new int[nums.length / 2][2];
        for (int i = 0; i < p.length; i++) {
            p[i][0] = Integer.parseInt(nums[2 * i]);
            p[i][1] = Integer.parseInt(nums[2 * i + 1]);
        }
        System.out.println(canFinish(n, p) ? "true" : "false");
    }
}
`,
      javascript: `const fs = require("fs");

function canFinish(n, prereqs) {
  // TODO: Implement topological sort / cycle detection
  return false;
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
console.log(canFinish(Number(lines[0]), JSON.parse(lines[1])) ? "true" : "false");
`,
      typescript: `import * as fs from "fs";

function canFinish(n: number, prereqs: number[][]): boolean {
  // TODO: Implement topological sort / cycle detection
  return false;
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
console.log(canFinish(Number(lines[0]), JSON.parse(lines[1])) ? "true" : "false");
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func canFinish(n int, prereqs [][]int) bool {
	// TODO: Implement topological sort / cycle detection
	return false
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	n, _ := strconv.Atoi(strings.TrimSpace(scanner.Text()))
	scanner.Scan()
	var prereqs [][]int
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &prereqs)
	fmt.Println(canFinish(n, prereqs))
}
`,
    },
    testCases: [
      { input: "2\n[[1,0]]", expectedOutput: "true", isHidden: false },
      { input: "2\n[[1,0],[0,1]]", expectedOutput: "false", isHidden: false },
      { input: "4\n[[1,0],[2,0],[3,1],[3,2]]", expectedOutput: "true", isHidden: true },
      { input: "3\n[[0,1],[1,2],[2,0]]", expectedOutput: "false", isHidden: true },
    ],
  },
  {
    slug: "lru-cache",
    title: "9. LRU Cache",
    difficulty: "MEDIUM",
    tags: ["Design", "Hash Map", "Linked List"],
    description: `Design a data structure that follows the constraints of a **Least Recently Used (LRU) cache**.

Implement the \`LRUCache\` class:
- \`LRUCache(capacity)\` Initialize the LRU cache with positive size \`capacity\`.
- \`get(key)\` Return the value of the \`key\` if it exists, otherwise return \`-1\`.
- \`put(key, value)\` Update the value of \`key\` if it exists, or insert the \`key-value\` pair. If the number of keys exceeds \`capacity\`, **evict** the least recently used key.

Both \`get\` and \`put\` must run in **$O(1)$ average time complexity**.

### Input / Output
- Line 1: JSON array of operations \`["LRUCache","put","put","get","put","get"]\`
- Line 2: JSON array of arguments \`[[2],[1,1],[2,2],[1],[3,3],[2]]\`
- Output: JSON array of results \`[null,null,null,1,null,-1]\``,
    constraints: `- $1 \\le \\text{capacity} \\le 3000$
- $0 \\le \\text{key} \\le 10^4$
- At most $2 \\times 10^5$ calls will be made to \`get\` and \`put\`.`,
    editorial: `Combine a hash map (\`key -> node\`) with a doubly linked list ordered by recency. On \`get\` or \`put\`, move the node to the head in $O(1)$. When capacity is exceeded, remove the tail node in $O(1)$.`,
    hints: [
      "A hash map gives O(1) lookup, while a doubly linked list gives O(1) removal and move-to-front.",
      "In Python OrderedDict, JS Map, or custom sentinel head/tail DLL, insertion order makes O(1) LRU easy.",
    ],
    starterCode: {
      python: `import json, sys

class LRUCache:
    def __init__(self, capacity: int):
        # TODO: Initialize O(1) cache structures
        self.cap = capacity

    def get(self, key: int) -> int:
        # TODO: Return value or -1 and mark recently used
        return -1

    def put(self, key: int, value: int) -> None:
        # TODO: Insert/update key and evict LRU if over capacity
        pass

if __name__ == "__main__":
    lines = sys.stdin.read().strip().splitlines()
    ops = json.loads(lines[0])
    args = json.loads(lines[1])
    lru = None
    out = []
    for op, arg in zip(ops, args):
        if op == "LRUCache":
            lru = LRUCache(arg[0])
            out.append(None)
        elif op == "get":
            out.append(lru.get(arg[0]))
        elif op == "put":
            lru.put(arg[0], arg[1])
            out.append(None)
    print(json.dumps(out, separators=(",", ":")))
`,
      cpp: `#include <iostream>
#include <list>
#include <unordered_map>
#include <vector>
#include <string>
using namespace std;

class LRUCache {
    int cap;
public:
    LRUCache(int capacity) : cap(capacity) {}
    int get(int key) {
        // TODO: Return value or -1
        return -1;
    }
    void put(int key, int value) {
        // TODO: Insert/update and evict LRU
    }
};

int main() {
    string opsLine, argsLine;
    getline(cin, opsLine); getline(cin, argsLine);
    vector<string> ops;
    for (size_t i = 0; i < opsLine.size(); ++i) {
        if (opsLine[i] == '"') {
            size_t j = opsLine.find('"', i + 1);
            ops.push_back(opsLine.substr(i + 1, j - i - 1));
            i = j;
        }
    }
    vector<vector<int>> args;
    vector<int> cur; int depth = 0;
    for (size_t i = 0; i < argsLine.size(); ++i) {
        if (argsLine[i] == '[') { depth++; if (depth == 2) cur.clear(); }
        else if (argsLine[i] == ']') { if (depth == 2) args.push_back(cur); depth--; }
        else if (isdigit(argsLine[i]) || argsLine[i] == '-') {
            size_t j = i + (argsLine[i] == '-' ? 1 : 0);
            while (j < argsLine.size() && isdigit(argsLine[j])) j++;
            cur.push_back(stoi(argsLine.substr(i, j - i)));
            i = j - 1;
        }
    }
    LRUCache* lru = nullptr;
    cout << "[";
    for (size_t i = 0; i < ops.size(); ++i) {
        if (i) cout << ",";
        if (ops[i] == "LRUCache") { lru = new LRUCache(args[i][0]); cout << "null"; }
        else if (ops[i] == "get") { cout << lru->get(args[i][0]); }
        else { lru->put(args[i][0], args[i][1]); cout << "null"; }
    }
    cout << "]\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    static class LRUCache {
        public LRUCache(int capacity) {
            // TODO: Initialize O(1) cache
        }
        public int getVal(int key) {
            return -1;
        }
        public void put(int key, int value) {
        }
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String opsLine = br.readLine().trim();
        String argsLine = br.readLine().trim();
        List<String> ops = new ArrayList<>();
        for (int i = 0; i < opsLine.length(); i++) {
            if (opsLine.charAt(i) == '"') {
                int j = opsLine.indexOf('"', i + 1);
                ops.add(opsLine.substring(i + 1, j));
                i = j;
            }
        }
        List<List<Integer>> parsed = new ArrayList<>();
        List<Integer> cur = null;
        int depth = 0;
        for (int i = 0; i < argsLine.length(); i++) {
            char c = argsLine.charAt(i);
            if (c == '[') { depth++; if (depth == 2) cur = new ArrayList<>(); }
            else if (c == ']') { if (depth == 2) parsed.add(cur); depth--; }
            else if (Character.isDigit(c) || c == '-') {
                int j = i + (c == '-' ? 1 : 0);
                while (j < argsLine.length() && Character.isDigit(argsLine.charAt(j))) j++;
                cur.add(Integer.parseInt(argsLine.substring(i, j)));
                i = j - 1;
            }
        }
        LRUCache lru = null;
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < ops.size(); i++) {
            if (i > 0) sb.append(",");
            String op = ops.get(i);
            List<Integer> a = parsed.get(i);
            if (op.equals("LRUCache")) { lru = new LRUCache(a.get(0)); sb.append("null"); }
            else if (op.equals("get")) { sb.append(lru.getVal(a.get(0))); }
            else { lru.put(a.get(0), a.get(1)); sb.append("null"); }
        }
        sb.append("]");
        System.out.println(sb);
    }
}
`,
      javascript: `const fs = require("fs");

class LRUCache {
  constructor(capacity) {
    // TODO: Initialize O(1) cache
    this.cap = capacity;
  }
  get(key) {
    return -1;
  }
  put(key, value) {
  }
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
const ops = JSON.parse(lines[0]);
const args = JSON.parse(lines[1]);
let lru = null;
const out = ops.map((op, i) => {
  if (op === "LRUCache") { lru = new LRUCache(args[i][0]); return null; }
  if (op === "get") return lru.get(args[i][0]);
  lru.put(args[i][0], args[i][1]); return null;
});
console.log(JSON.stringify(out));
`,
      typescript: `import * as fs from "fs";

class LRUCache {
  private cap: number;
  constructor(capacity: number) {
    // TODO: Initialize O(1) cache
    this.cap = capacity;
  }
  get(key: number): number {
    return -1;
  }
  put(key: number, value: number): void {
  }
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
const ops: string[] = JSON.parse(lines[0]);
const args: number[][] = JSON.parse(lines[1]);
let lru: LRUCache;
const out = ops.map((op, i) => {
  if (op === "LRUCache") { lru = new LRUCache(args[i][0]); return null; }
  if (op === "get") return lru.get(args[i][0]);
  lru.put(args[i][0], args[i][1]); return null;
});
console.log(JSON.stringify(out));
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strings"
)

type LRUCache struct {
	cap int
}

func Constructor(capacity int) LRUCache {
	// TODO: Initialize O(1) cache
	return LRUCache{cap: capacity}
}
func (c *LRUCache) Get(key int) int {
	return -1
}
func (c *LRUCache) Put(key, value int) {
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	var ops []string
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &ops)
	scanner.Scan()
	var args [][]int
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &args)
	var lru LRUCache
	out := make([]any, len(ops))
	for i, op := range ops {
		switch op {
		case "LRUCache":
			lru = Constructor(args[i][0])
			out[i] = nil
		case "get":
			out[i] = lru.Get(args[i][0])
		case "put":
			lru.Put(args[i][0], args[i][1])
			out[i] = nil
		}
	}
	res, _ := json.Marshal(out)
	fmt.Println(string(res))
}
`,
    },
    testCases: [
      {
        input: `["LRUCache","put","put","get","put","get","put","get","get","get"]\n[[2],[1,1],[2,2],[1],[3,3],[2],[4,4],[1],[3],[4]]`,
        expectedOutput: `[null,null,null,1,null,-1,null,-1,3,4]`,
        isHidden: false,
      },
      {
        input: `["LRUCache","put","put","get","put","get"]\n[[1],[2,1],[2,2],[2],[3,3],[2]]`,
        expectedOutput: `[null,null,null,2,null,-1]`,
        isHidden: true,
      },
    ],
  },
  {
    slug: "word-ladder",
    title: "10. Word Ladder",
    difficulty: "HARD",
    tags: ["Graphs", "BFS", "Strings"],
    description: `A **transformation sequence** from word \`beginWord\` to word \`endWord\` using a dictionary \`wordList\` is a sequence of words \`beginWord -> s_1 -> s_2 -> ... -> s_k\` such that:
- Every adjacent pair of words differs by a **single letter**.
- Every $s_i$ for $1 \\le i \\le k$ is in \`wordList\`. Note that \`beginWord\` does not need to be in \`wordList\`.
- $s_k == \\text{endWord}$

Return the **number of words** in the shortest transformation sequence from \`beginWord\` to \`endWord\`, or \`0\` if no such sequence exists.

### Complexity Target
- Standard BFS over single-character mutations: $O(M^2 \\cdot N)$ where $M = \\text{word.length}$ and $N = |\\text{wordList}|$.`,
    constraints: `- $1 \\le \\text{beginWord.length} \\le 10$
- $\\text{endWord.length} == \\text{beginWord.length}$
- $1 \\le \\text{wordList.length} \\le 5000$`,
    editorial: `Run Breadth-First Search starting from \`beginWord\` at distance \`1\`. At each word, mutate each position \`i\` through \`'a'..'z'\`; if the candidate is in \`wordSet\`, enqueue it with \`dist + 1\` and erase it from \`wordSet\` immediately to avoid revisiting.`,
    hints: [
      "Think of each word as a node in an unweighted graph; edges connect words differing by 1 character.",
      "Because all edges have weight 1, BFS guarantees the shortest path on first visit to endWord.",
    ],
    starterCode: {
      python: `import json, sys

def ladder_length(begin_word: str, end_word: str, word_list: list[str]) -> int:
    # TODO: Implement shortest-path BFS
    return 0

if __name__ == "__main__":
    lines = sys.stdin.read().strip().splitlines()
    begin_w = lines[0].strip()
    end_w = lines[1].strip()
    words = json.loads(lines[2])
    print(ladder_length(begin_w, end_w, words))
`,
      cpp: `#include <iostream>
#include <unordered_set>
#include <queue>
#include <vector>
#include <string>
using namespace std;

int ladderLength(string beginWord, string endWord, const vector<string>& wordList) {
    // TODO: Implement shortest-path BFS
    return 0;
}

int main() {
    string b, e, listLine;
    getline(cin, b); getline(cin, e); getline(cin, listLine);
    vector<string> words;
    for (size_t i = 0; i < listLine.size(); ++i) {
        if (listLine[i] == '"') {
            size_t j = listLine.find('"', i + 1);
            words.push_back(listLine.substr(i + 1, j - i - 1));
            i = j;
        }
    }
    cout << ladderLength(b, e, words) << "\\n";
    return 0;
}
`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static int ladderLength(String beginWord, String endWord, List<String> wordList) {
        // TODO: Implement shortest-path BFS
        return 0;
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String b = br.readLine().trim();
        String e = br.readLine().trim();
        String raw = br.readLine().trim();
        List<String> words = new ArrayList<>();
        for (int i = 0; i < raw.length(); i++) {
            if (raw.charAt(i) == '"') {
                int j = raw.indexOf('"', i + 1);
                words.add(raw.substring(i + 1, j));
                i = j;
            }
        }
        System.out.println(ladderLength(b, e, words));
    }
}
`,
      javascript: `const fs = require("fs");

function ladderLength(beginWord, endWord, wordList) {
  // TODO: Implement shortest-path BFS
  return 0;
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
console.log(ladderLength(lines[0].trim(), lines[1].trim(), JSON.parse(lines[2])));
`,
      typescript: `import * as fs from "fs";

function ladderLength(beginWord: string, endWord: string, wordList: string[]): number {
  // TODO: Implement shortest-path BFS
  return 0;
}

const lines = fs.readFileSync(0, "utf8").trim().split(/\\r?\\n/);
console.log(ladderLength(lines[0].trim(), lines[1].trim(), JSON.parse(lines[2])));
`,
      go: `package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strings"
)

func ladderLength(beginWord, endWord string, wordList []string) int {
	// TODO: Implement shortest-path BFS
	return 0
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Scan()
	b := strings.TrimSpace(scanner.Text())
	scanner.Scan()
	e := strings.TrimSpace(scanner.Text())
	scanner.Scan()
	var words []string
	_ = json.Unmarshal([]byte(strings.TrimSpace(scanner.Text())), &words)
	fmt.Println(ladderLength(b, e, words))
}
`,
    },
    testCases: [
      { input: `hit\ncog\n["hot","dot","dog","lot","log","cog"]`, expectedOutput: "5", isHidden: false, explanation: "hit -> hot -> dot -> dog -> cog" },
      { input: `hit\ncog\n["hot","dot","dog","lot","log"]`, expectedOutput: "0", isHidden: false },
      { input: `a\nc\n["a","b","c"]`, expectedOutput: "2", isHidden: true },
    ],
  },
];
