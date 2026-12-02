import { LanguageConfig, LanguageId } from "./types";

export const LANGUAGES: Record<LanguageId, LanguageConfig> = {
  python: {
    id: "python",
    label: "Python 3.12",
    monacoLanguage: "python",
    extension: "py",
    judge0Id: 100, // Python 3.12.5 on Judge0 CE
    pistonLanguage: "python",
    pistonVersion: "3.10.0",
    dockerImage: "python:3.12-alpine",
    defaultTemplate: `import sys

def solve():
    data = sys.stdin.read().strip()
    print(data)

if __name__ == "__main__":
    solve()
`,
  },
  cpp: {
    id: "cpp",
    label: "C++ (GCC 14 / C++20)",
    monacoLanguage: "cpp",
    extension: "cpp",
    judge0Id: 105, // C++ (GCC 14.1.0) on Judge0 CE
    pistonLanguage: "c++",
    pistonVersion: "10.2.0",
    dockerImage: "gcc:14",
    defaultTemplate: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string line;
    while (getline(cin, line)) {
        cout << line << "\\n";
    }
    return 0;
}
`,
  },
  java: {
    id: "java",
    label: "Java 17",
    monacoLanguage: "java",
    extension: "java",
    judge0Id: 91, // Java (JDK 17.0.6) on Judge0 CE
    pistonLanguage: "java",
    pistonVersion: "15.0.2",
    dockerImage: "eclipse-temurin:17-jdk-alpine",
    defaultTemplate: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String line;
        while ((line = br.readLine()) != null) {
            System.out.println(line);
        }
    }
}
`,
  },
  javascript: {
    id: "javascript",
    label: "JavaScript (Node 20)",
    monacoLanguage: "javascript",
    extension: "js",
    judge0Id: 97, // JavaScript (Node.js 20.17.0) on Judge0 CE
    pistonLanguage: "javascript",
    pistonVersion: "18.15.0",
    dockerImage: "node:20-alpine",
    defaultTemplate: `const fs = require("fs");

function solve() {
  const input = fs.readFileSync(0, "utf8").trim();
  console.log(input);
}

solve();
`,
  },
  typescript: {
    id: "typescript",
    label: "TypeScript 5.6",
    monacoLanguage: "typescript",
    extension: "ts",
    judge0Id: 101, // TypeScript (5.6.2) on Judge0 CE
    pistonLanguage: "typescript",
    pistonVersion: "5.0.3",
    dockerImage: "node:22-alpine",
    defaultTemplate: `import * as fs from "fs";

function solve(): void {
  const input: string = fs.readFileSync(0, "utf8").trim();
  console.log(input);
}

solve();
`,
  },
  go: {
    id: "go",
    label: "Go 1.22",
    monacoLanguage: "go",
    extension: "go",
    judge0Id: 106, // Go (1.22.0) on Judge0 CE
    pistonLanguage: "go",
    pistonVersion: "1.16.2",
    dockerImage: "golang:1.22-alpine",
    defaultTemplate: `package main

import (
	"bufio"
	"fmt"
	"os"
)

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	for scanner.Scan() {
		fmt.Println(scanner.Text())
	}
}
`,
  },
};

export const LANGUAGE_LIST: LanguageConfig[] = Object.values(LANGUAGES);
