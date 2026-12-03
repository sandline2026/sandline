export interface McqQuestion {
  id: number;
  category: "Frontend Engineering" | "Aptitude & Logic";
  topic: string;
  question: string;
  codeSnippet?: string;
  options: [string, string, string, string];
}

export interface CodingQuestion {
  id: string;
  title: string;
  difficulty: "Moderate";
  topic: string;
  problemStatement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  samples: {
    input: string;
    output: string;
    explanation: string;
  }[];
  starterCode: {
    python: string;
    cpp: string;
  };
}

export const EXAM_WINDOW_START_ISO = "2026-12-05T14:00:00+05:30";
export const EXAM_WINDOW_END_ISO = "2026-12-05T15:30:00+05:30";
export const ASSESSMENT_DURATION_MINUTES = 90;
export const MAX_PROCTOR_WARNINGS = 3;

export const ROUND3_MCQS: McqQuestion[] = [
  // ================= FRONTEND ENGINEERING (8 Questions) =================
  {
    id: 1,
    category: "Frontend Engineering",
    topic: "JavaScript Event Loop",
    question: "What will be printed to the console in exact order when the following JavaScript code executes?",
    codeSnippet: `console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve()
  .then(() => console.log("3"))
  .then(() => console.log("4"));
console.log("5");`,
    options: [
      "1, 5, 2, 3, 4",
      "1, 5, 3, 4, 2",
      "1, 3, 4, 5, 2",
      "1, 2, 3, 4, 5",
    ],
  },
  {
    id: 2,
    category: "Frontend Engineering",
    topic: "React State Batching",
    question: "Initially count is 0. In React 19, what will the rendered value of `count` be immediately after `handleClick` runs once?",
    codeSnippet: `const [count, setCount] = useState(0);

function handleClick() {
  setCount(count + 1);
  setCount((prev) => prev + 2);
  setCount(count + 1);
}`,
    options: ["4", "3", "2", "1"],
  },
  {
    id: 3,
    category: "Frontend Engineering",
    topic: "Scope & Hoisting",
    question: "What will `outer()` log to the console when invoked?",
    codeSnippet: `let x = 10;
function outer() {
  console.log(x);
  if (false) {
    var x = 20;
  }
}
outer();`,
    options: ["10", "20", "undefined", "ReferenceError"],
  },
  {
    id: 4,
    category: "Frontend Engineering",
    topic: "React Hooks",
    question: "Which scenario will trigger an infinite re-render loop inside a React functional component?",
    options: [
      "Using useRef to store a mutable timer ID without adding it to useEffect dependencies",
      "Creating an inline object `const filters = { active: true }` during render, listing `filters` in useEffect deps, and calling `setState` inside that useEffect",
      "Passing a memoized callback from useCallback to a child component",
      "Calling two useState setters sequentially inside an onClick event handler",
    ],
  },
  {
    id: 5,
    category: "Frontend Engineering",
    topic: "Next.js App Router",
    question: "In Next.js App Router, you want to fetch live product inventory from PostgreSQL cleanly on the server while also rendering an interactive 'Add to Cart' button that uses React hooks (`useState`). What is the recommended architecture?",
    options: [
      "Mark the entire page file as 'use client' and query the database directly inside useEffect",
      "Keep the page as a Server Component to fetch data on the server, and extract only the interactive button into a separate `'use client'` child component receiving serializable props",
      "Import `useState` directly inside a Server Component without `'use client'`",
      "Pass a server-side database connection callback function as a prop from the Server Component to the Client Component",
    ],
  },
  {
    id: 6,
    category: "Frontend Engineering",
    topic: "CSS Flexbox Layout",
    question: "Inside a `display: flex` row, a product title has `white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` inside a `flex: 1` child container, but it still pushes the sibling price tag off-screen instead of truncating. Which CSS fix resolves this?",
    options: [
      "Add `min-width: 0` on the `flex: 1` child container",
      "Add `flex-shrink: 0` on the title element",
      "Change `display: flex` on the parent to `display: inline-block`",
      "Add `word-break: keep-all` to the price tag",
    ],
  },
  {
    id: 7,
    category: "Frontend Engineering",
    topic: "Immutability & References",
    question: "What will be logged after executing the snippet below?",
    codeSnippet: `const order = { id: 101, meta: { coupon: "NONE" } };
const updated = { ...order };
updated.id = 202;
updated.meta.coupon = "RESORT10";
console.log(order.id, order.meta.coupon);`,
    options: [
      '101 "NONE"',
      '202 "RESORT10"',
      '101 "RESORT10"',
      '202 "NONE"',
    ],
  },
  {
    id: 8,
    category: "Frontend Engineering",
    topic: "Web APIs & CORS",
    question: "When a browser sends a cross-origin `POST` request from `https://sandline.store` to an external API, which of the following will automatically trigger a CORS preflight `OPTIONS` request?",
    options: [
      "Including query parameters like `?currency=INR` in the URL",
      "Sending `Content-Type: application/json` or a custom `Authorization` header",
      "Using HTTPS instead of HTTP for the endpoint",
      "Sending a `GET` request with no custom headers",
    ],
  },

  // ================= APTITUDE & LOGICAL REASONING (7 Questions) =================
  {
    id: 9,
    category: "Aptitude & Logic",
    topic: "Profit, Loss & Discounts",
    question: "A luxury resort dress is marked at ₹5,000. The store offers two successive discounts of 20% and 10%. If the store still earns a 20% profit on its cost price, what is the cost price of the dress?",
    options: ["₹2,800", "₹3,000", "₹3,200", "₹3,125"],
  },
  {
    id: 10,
    category: "Aptitude & Logic",
    topic: "Time, Speed & Distance",
    question: "Two trains of lengths 180 metres and 220 metres are running in opposite directions on parallel tracks at 54 km/h and 36 km/h respectively. How many seconds will they take to completely cross each other?",
    options: ["12 seconds", "14 seconds", "16 seconds", "18 seconds"],
  },
  {
    id: 11,
    category: "Aptitude & Logic",
    topic: "Time & Work",
    question: "Developer A can finish a feature in 12 days, and Developer B can finish the same feature in 18 days. They work together for 4 days, after which A leaves. How many more days will B alone take to finish the remaining work?",
    options: ["6 days", "7 days", "8 days", "9 days"],
  },
  {
    id: 12,
    category: "Aptitude & Logic",
    topic: "Mixtures & Ratios",
    question: "A 60-litre solution contains liquid A and water in the ratio 3 : 2. How many litres of pure water must be added so that the ratio of liquid A to water becomes 3 : 4?",
    options: ["18 litres", "20 litres", "24 litres", "30 litres"],
  },
  {
    id: 13,
    category: "Aptitude & Logic",
    topic: "Probability & Combinatorics",
    question: "From a pool of 5 developers and 3 designers, a 3-member launch team is chosen at random. What is the probability that the team contains at least 2 developers?",
    options: ["3/7", "4/7", "5/7", "25/56"],
  },
  {
    id: 14,
    category: "Aptitude & Logic",
    topic: "Number Series",
    question: "Find the missing number in the series: 7, 13, 25, 45, 75, ?",
    options: ["105", "112", "117", "121"],
  },
  {
    id: 15,
    category: "Aptitude & Logic",
    topic: "E-Commerce Conversion Math",
    question: "Out of 4,000 store visitors, 15% add an item to their cart. Of those who add to cart, 40% reach checkout, and 50% of checkout users complete payment with an Average Order Value (AOV) of ₹4,500. What is the total revenue generated?",
    options: ["₹4,80,000", "₹5,40,000", "₹6,00,000", "₹5,20,000"],
  },
];

export const ROUND3_CODING: CodingQuestion[] = [
  {
    id: "code-1",
    title: "1. Maximum Bundle Value Within Voucher Budget",
    difficulty: "Moderate",
    topic: "Sorting & Two Pointers",
    problemStatement:
      "You are given an integer array `prices` of length N representing prices of individual resortwear garments in a catalog, and an integer `budget` representing a customer's maximum voucher limit. Find the maximum total price of TWO distinct items (different indices) whose combined price is less than or equal to `budget`. If no valid pair exists, output `-1`.",
    inputFormat:
      "First line contains two space-separated integers `N` and `budget`.\nSecond line contains `N` space-separated integers representing `prices[i]`.",
    outputFormat:
      "Print a single integer representing the maximum valid pair sum `<= budget`, or `-1` if impossible.",
    constraints: [
      "2 <= N <= 10^5",
      "1 <= prices[i], budget <= 10^9",
      "Expected Time Complexity: O(N log N)",
    ],
    samples: [
      {
        input: "5 100\n34 70 22 60 48",
        output: "94",
        explanation: "Choosing items priced 34 and 60 yields 94, which is the highest sum <= 100 (using two distinct items).",
      },
      {
        input: "3 40\n25 30 35",
        output: "-1",
        explanation: "Smallest possible pair is 25 + 30 = 55 > 40, so output is -1.",
      },
    ],
    starterCode: {
      python: `import sys

def max_bundle_value(prices, budget):
    # Write your O(N log N) solution here
    pass

if __name__ == "__main__":
    data = sys.stdin.read().split()
    if data:
        n = int(data[0])
        budget = int(data[1])
        prices = list(map(int, data[2:2 + n]))
        print(max_bundle_value(prices, budget))
`,
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

long long maxBundleValue(vector<long long>& prices, long long budget) {
    // Write your O(N log N) solution here
    return -1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long budget;
    if (!(cin >> n >> budget)) return 0;
    vector<long long> prices(n);
    for (int i = 0; i < n; i++) cin >> prices[i];
    cout << maxBundleValue(prices, budget) << "\\n";
    return 0;
}
`,
    },
  },
  {
    id: "code-2",
    title: "2. Count Contiguous Subarrays With Exact Sum K",
    difficulty: "Moderate",
    topic: "Prefix Sums & Hash Map",
    problemStatement:
      "Given an integer array `nums` of length N (which may contain positive, zero, or negative values representing net daily inventory/order adjustments) and a target integer `K`, return the total number of non-empty contiguous subarrays whose elements sum to exactly `K`.",
    inputFormat:
      "First line contains two space-separated integers `N` and `K`.\nSecond line contains `N` space-separated integers representing `nums[i]`.",
    outputFormat:
      "Print a single integer denoting the total count of contiguous subarrays with sum equal to `K`.",
    constraints: [
      "1 <= N <= 10^5",
      "-10^4 <= nums[i] <= 10^4",
      "-10^9 <= K <= 10^9",
      "Expected Time Complexity: O(N) — O(N^2) brute force will fail large test cases.",
    ],
    samples: [
      {
        input: "6 3\n1 -1 2 3 -2 2",
        output: "4",
        explanation: "Valid subarrays summing to 3 are [3], [1, -1, 2, 3, -2], [2, 3, -2], and [3, -2, 2].",
      },
      {
        input: "3 2\n1 1 1",
        output: "2",
        explanation: "Subarrays [1, 1] at indices (0..1) and (1..2) both sum to 2.",
      },
    ],
    starterCode: {
      python: `import sys

def count_subarrays_with_sum(nums, k):
    # Write your O(N) prefix-sum + hashmap solution here
    pass

if __name__ == "__main__":
    data = sys.stdin.read().split()
    if data:
        n = int(data[0])
        k = int(data[1])
        nums = list(map(int, data[2:2 + n]))
        print(count_subarrays_with_sum(nums, k))
`,
      cpp: `#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

long long countSubarraysWithSum(const vector<long long>& nums, long long k) {
    // Write your O(N) prefix-sum + unordered_map solution here
    return 0;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    cout << countSubarraysWithSum(nums, k) << "\\n";
    return 0;
}
`,
    },
  },
];
