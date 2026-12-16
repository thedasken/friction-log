/**
 * Every server entry point must check the owner allowlist itself: proxy.ts
 * only checks that *a* session exists.
 *
 * Options: { guard, scope, exempt? }
 * - scope "use-server": exported functions of a "use server" file, plus inline
 *   functions whose body starts with "use server" (Server Actions).
 * - scope "exports": every exported function of the file (Route Handlers).
 * - guard: name of the function that must be called in the body.
 * - exempt: export names allowed to skip the guard (e.g. signOut).
 */

const HTTP_METHODS = new Set([
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "DELETE",
  "PATCH",
  "OPTIONS",
])

function hasDirective(body, directive) {
  if (!body || (body.type !== "BlockStatement" && body.type !== "Program")) {
    return false
  }
  return body.body.some(
    (statement) =>
      statement.type === "ExpressionStatement" &&
      statement.directive === directive
  )
}

function isFunction(node) {
  return (
    node?.type === "FunctionDeclaration" ||
    node?.type === "FunctionExpression" ||
    node?.type === "ArrowFunctionExpression"
  )
}

function callsGuard(node, guard) {
  if (!node || typeof node.type !== "string") return false
  if (
    node.type === "CallExpression" &&
    node.callee.type === "Identifier" &&
    node.callee.name === guard
  ) {
    return true
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === "parent") continue
    const children = Array.isArray(value) ? value : [value]
    for (const child of children) {
      if (child && typeof child === "object" && callsGuard(child, guard)) {
        return true
      }
    }
  }
  return false
}

/** @type {import("eslint").Rule.RuleModule} */
const requireOwnerGuard = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Require server entry points to call the owner guard (allowlist)",
    },
    schema: [
      {
        type: "object",
        properties: {
          guard: { type: "string" },
          scope: { enum: ["use-server", "exports"] },
          exempt: { type: "array", items: { type: "string" } },
        },
        required: ["guard", "scope"],
        additionalProperties: false,
      },
    ],
    messages: {
      missingGuard:
        "'{{name}}' is a server entry point: call {{guard}}() before anything else (see lib/auth/owner.ts).",
      unverifiable:
        "Export this server entry point as a function that calls {{guard}}() so the owner guard can be checked.",
    },
  },

  create(context) {
    const { guard, scope, exempt = [] } = context.options[0]
    let fileIsServer = false

    function check(name, fn, reportNode) {
      if (exempt.includes(name)) return
      if (!callsGuard(fn.body, guard)) {
        context.report({
          node: reportNode,
          messageId: "missingGuard",
          data: { name, guard },
        })
      }
    }

    function unverifiable(node) {
      context.report({ node, messageId: "unverifiable", data: { guard } })
    }

    function inScope() {
      return scope === "exports" || fileIsServer
    }

    function checkDeclaration(declaration) {
      if (declaration.type === "FunctionDeclaration") {
        check(declaration.id.name, declaration, declaration.id)
        return
      }
      if (declaration.type !== "VariableDeclaration") return
      for (const declarator of declaration.declarations) {
        if (declarator.id.type !== "Identifier") {
          unverifiable(declarator.id)
          continue
        }
        const name = declarator.id.name
        if (isFunction(declarator.init)) {
          check(name, declarator.init, declarator.id)
        } else if (scope === "use-server" || HTTP_METHODS.has(name)) {
          unverifiable(declarator.id)
        }
      }
    }

    return {
      Program(node) {
        fileIsServer = hasDirective(node, "use server")
      },

      ExportNamedDeclaration(node) {
        if (!inScope()) return
        if (node.declaration) {
          checkDeclaration(node.declaration)
        } else if (scope === "use-server" || node.specifiers.length) {
          const names = node.specifiers.map((s) => s.exported.name)
          if (
            scope === "use-server" ||
            names.some((n) => HTTP_METHODS.has(n))
          ) {
            unverifiable(node)
          }
        }
      },

      ExportDefaultDeclaration(node) {
        if (!inScope() || scope === "exports") return
        if (isFunction(node.declaration)) {
          check("default", node.declaration, node)
        }
      },

      // Inline Server Actions: async function save() { "use server"; ... }
      ":function"(node) {
        if (fileIsServer || !hasDirective(node.body, "use server")) return
        const name =
          node.id?.name ??
          (node.parent.type === "VariableDeclarator" &&
          node.parent.id.type === "Identifier"
            ? node.parent.id.name
            : "inline Server Action")
        check(name, node, node.id ?? node)
      },
    }
  },
}

export default requireOwnerGuard
