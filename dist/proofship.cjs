var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e2) {
    throw err = [e2], e2;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e2) {
    throw mod = 0, e2;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key4 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key4) && key4 !== except)
        __defProp(to, key4, { get: () => from[key4], enumerable: !(desc = __getOwnPropDesc(from, key4)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/semver/internal/lrucache.js
var require_lrucache = __commonJS({
  "node_modules/semver/internal/lrucache.js"(exports2, module2) {
    "use strict";
    var LRUCache = class {
      constructor() {
        this.max = 1e3;
        this.map = /* @__PURE__ */ new Map();
      }
      get(key4) {
        const value = this.map.get(key4);
        if (value === void 0) {
          return void 0;
        } else {
          this.map.delete(key4);
          this.map.set(key4, value);
          return value;
        }
      }
      delete(key4) {
        return this.map.delete(key4);
      }
      set(key4, value) {
        const deleted = this.delete(key4);
        if (!deleted && value !== void 0) {
          if (this.map.size >= this.max) {
            const firstKey = this.map.keys().next().value;
            this.delete(firstKey);
          }
          this.map.set(key4, value);
        }
        return this;
      }
    };
    module2.exports = LRUCache;
  }
});

// node_modules/semver/internal/parse-options.js
var require_parse_options = __commonJS({
  "node_modules/semver/internal/parse-options.js"(exports2, module2) {
    "use strict";
    var looseOption = Object.freeze({ loose: true });
    var emptyOpts = Object.freeze({});
    var parseOptions = (options3) => {
      if (!options3) {
        return emptyOpts;
      }
      if (typeof options3 !== "object") {
        return looseOption;
      }
      return options3;
    };
    module2.exports = parseOptions;
  }
});

// node_modules/semver/internal/constants.js
var require_constants = __commonJS({
  "node_modules/semver/internal/constants.js"(exports2, module2) {
    "use strict";
    var SEMVER_SPEC_VERSION = "2.0.0";
    var MAX_LENGTH = 256;
    var MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER || /* istanbul ignore next */
    9007199254740991;
    var MAX_SAFE_COMPONENT_LENGTH = 16;
    var MAX_SAFE_BUILD_LENGTH = MAX_LENGTH - 6;
    var RELEASE_TYPES = [
      "major",
      "premajor",
      "minor",
      "preminor",
      "patch",
      "prepatch",
      "prerelease"
    ];
    module2.exports = {
      MAX_LENGTH,
      MAX_SAFE_COMPONENT_LENGTH,
      MAX_SAFE_BUILD_LENGTH,
      MAX_SAFE_INTEGER,
      RELEASE_TYPES,
      SEMVER_SPEC_VERSION,
      FLAG_INCLUDE_PRERELEASE: 1,
      FLAG_LOOSE: 2
    };
  }
});

// node_modules/semver/internal/debug.js
var require_debug = __commonJS({
  "node_modules/semver/internal/debug.js"(exports2, module2) {
    "use strict";
    var debug = typeof process === "object" && process.env && process.env.NODE_DEBUG && /\bsemver\b/i.test(process.env.NODE_DEBUG) ? (...args) => console.error("SEMVER", ...args) : () => {
    };
    module2.exports = debug;
  }
});

// node_modules/semver/internal/re.js
var require_re = __commonJS({
  "node_modules/semver/internal/re.js"(exports2, module2) {
    "use strict";
    var {
      MAX_SAFE_COMPONENT_LENGTH,
      MAX_SAFE_BUILD_LENGTH,
      MAX_LENGTH
    } = require_constants();
    var debug = require_debug();
    exports2 = module2.exports = {};
    var re2 = exports2.re = [];
    var safeRe = exports2.safeRe = [];
    var src = exports2.src = [];
    var safeSrc = exports2.safeSrc = [];
    var t = exports2.t = {};
    var R2 = 0;
    var LETTERDASHNUMBER = "[a-zA-Z0-9-]";
    var safeRegexReplacements = [
      ["\\s", 1],
      ["\\d", MAX_LENGTH],
      [LETTERDASHNUMBER, MAX_SAFE_BUILD_LENGTH]
    ];
    var makeSafeRegex = (value) => {
      for (const [token, max] of safeRegexReplacements) {
        value = value.split(`${token}*`).join(`${token}{0,${max}}`).split(`${token}+`).join(`${token}{1,${max}}`);
      }
      return value;
    };
    var createToken = (name, value, isGlobal) => {
      const safe3 = makeSafeRegex(value);
      const index = R2++;
      debug(name, index, value);
      t[name] = index;
      src[index] = value;
      safeSrc[index] = safe3;
      re2[index] = new RegExp(value, isGlobal ? "g" : void 0);
      safeRe[index] = new RegExp(safe3, isGlobal ? "g" : void 0);
    };
    createToken("NUMERICIDENTIFIER", "0|[1-9]\\d*");
    createToken("NUMERICIDENTIFIERLOOSE", "\\d+");
    createToken("NONNUMERICIDENTIFIER", `\\d*[a-zA-Z-]${LETTERDASHNUMBER}*`);
    createToken("MAINVERSION", `(${src[t.NUMERICIDENTIFIER]})\\.(${src[t.NUMERICIDENTIFIER]})\\.(${src[t.NUMERICIDENTIFIER]})`);
    createToken("MAINVERSIONLOOSE", `(${src[t.NUMERICIDENTIFIERLOOSE]})\\.(${src[t.NUMERICIDENTIFIERLOOSE]})\\.(${src[t.NUMERICIDENTIFIERLOOSE]})`);
    createToken("PRERELEASEIDENTIFIER", `(?:${src[t.NONNUMERICIDENTIFIER]}|${src[t.NUMERICIDENTIFIER]})`);
    createToken("PRERELEASEIDENTIFIERLOOSE", `(?:${src[t.NONNUMERICIDENTIFIER]}|${src[t.NUMERICIDENTIFIERLOOSE]})`);
    createToken("PRERELEASE", `(?:-(${src[t.PRERELEASEIDENTIFIER]}(?:\\.${src[t.PRERELEASEIDENTIFIER]})*))`);
    createToken("PRERELEASELOOSE", `(?:-?(${src[t.PRERELEASEIDENTIFIERLOOSE]}(?:\\.${src[t.PRERELEASEIDENTIFIERLOOSE]})*))`);
    createToken("BUILDIDENTIFIER", `${LETTERDASHNUMBER}+`);
    createToken("BUILD", `(?:\\+(${src[t.BUILDIDENTIFIER]}(?:\\.${src[t.BUILDIDENTIFIER]})*))`);
    createToken("FULLPLAIN", `v?${src[t.MAINVERSION]}${src[t.PRERELEASE]}?${src[t.BUILD]}?`);
    createToken("FULL", `^${src[t.FULLPLAIN]}$`);
    createToken("LOOSEPLAIN", `[v=\\s]*${src[t.MAINVERSIONLOOSE]}${src[t.PRERELEASELOOSE]}?${src[t.BUILD]}?`);
    createToken("LOOSE", `^${src[t.LOOSEPLAIN]}$`);
    createToken("GTLT", "((?:<|>)?=?)");
    createToken("XRANGEIDENTIFIERLOOSE", `${src[t.NUMERICIDENTIFIERLOOSE]}|x|X|\\*`);
    createToken("XRANGEIDENTIFIER", `${src[t.NUMERICIDENTIFIER]}|x|X|\\*`);
    createToken("XRANGEPLAIN", `[v=\\s]*(${src[t.XRANGEIDENTIFIER]})(?:\\.(${src[t.XRANGEIDENTIFIER]})(?:\\.(${src[t.XRANGEIDENTIFIER]})(?:${src[t.PRERELEASE]})?${src[t.BUILD]}?)?)?`);
    createToken("XRANGEPLAINLOOSE", `[v=\\s]*(${src[t.XRANGEIDENTIFIERLOOSE]})(?:\\.(${src[t.XRANGEIDENTIFIERLOOSE]})(?:\\.(${src[t.XRANGEIDENTIFIERLOOSE]})(?:${src[t.PRERELEASELOOSE]})?${src[t.BUILD]}?)?)?`);
    createToken("XRANGE", `^${src[t.GTLT]}\\s*${src[t.XRANGEPLAIN]}$`);
    createToken("XRANGELOOSE", `^${src[t.GTLT]}\\s*${src[t.XRANGEPLAINLOOSE]}$`);
    createToken("COERCEPLAIN", `${"(^|[^\\d])(\\d{1,"}${MAX_SAFE_COMPONENT_LENGTH}})(?:\\.(\\d{1,${MAX_SAFE_COMPONENT_LENGTH}}))?(?:\\.(\\d{1,${MAX_SAFE_COMPONENT_LENGTH}}))?`);
    createToken("COERCE", `${src[t.COERCEPLAIN]}(?:$|[^\\d])`);
    createToken("COERCEFULL", src[t.COERCEPLAIN] + `(?:${src[t.PRERELEASE]})?(?:${src[t.BUILD]})?(?:$|[^\\d])`);
    createToken("COERCERTL", src[t.COERCE], true);
    createToken("COERCERTLFULL", src[t.COERCEFULL], true);
    createToken("LONETILDE", "(?:~>?)");
    createToken("TILDETRIM", `(\\s*)${src[t.LONETILDE]}\\s+`, true);
    exports2.tildeTrimReplace = "$1~";
    createToken("TILDE", `^${src[t.LONETILDE]}${src[t.XRANGEPLAIN]}$`);
    createToken("TILDELOOSE", `^${src[t.LONETILDE]}${src[t.XRANGEPLAINLOOSE]}$`);
    createToken("LONECARET", "(?:\\^)");
    createToken("CARETTRIM", `(\\s*)${src[t.LONECARET]}\\s+`, true);
    exports2.caretTrimReplace = "$1^";
    createToken("CARET", `^${src[t.LONECARET]}${src[t.XRANGEPLAIN]}$`);
    createToken("CARETLOOSE", `^${src[t.LONECARET]}${src[t.XRANGEPLAINLOOSE]}$`);
    createToken("COMPARATORLOOSE", `^${src[t.GTLT]}\\s*(${src[t.LOOSEPLAIN]})$|^$`);
    createToken("COMPARATOR", `^${src[t.GTLT]}\\s*(${src[t.FULLPLAIN]})$|^$`);
    createToken("COMPARATORTRIM", `(\\s*)${src[t.GTLT]}\\s*(${src[t.LOOSEPLAIN]}|${src[t.XRANGEPLAIN]})`, true);
    exports2.comparatorTrimReplace = "$1$2$3";
    createToken("HYPHENRANGE", `^\\s*(${src[t.XRANGEPLAIN]})\\s+-\\s+(${src[t.XRANGEPLAIN]})\\s*$`);
    createToken("HYPHENRANGELOOSE", `^\\s*(${src[t.XRANGEPLAINLOOSE]})\\s+-\\s+(${src[t.XRANGEPLAINLOOSE]})\\s*$`);
    createToken("STAR", "(<|>)?=?\\s*\\*");
    createToken("GTE0", "^\\s*>=\\s*0\\.0\\.0\\s*$");
    createToken("GTE0PRE", "^\\s*>=\\s*0\\.0\\.0-0\\s*$");
  }
});

// node_modules/semver/internal/identifiers.js
var require_identifiers = __commonJS({
  "node_modules/semver/internal/identifiers.js"(exports2, module2) {
    "use strict";
    var numeric = /^[0-9]+$/;
    var compareIdentifiers = (a, b2) => {
      if (typeof a === "number" && typeof b2 === "number") {
        return a === b2 ? 0 : a < b2 ? -1 : 1;
      }
      const anum = numeric.test(a);
      const bnum = numeric.test(b2);
      if (anum && bnum) {
        a = +a;
        b2 = +b2;
      }
      return a === b2 ? 0 : anum && !bnum ? -1 : bnum && !anum ? 1 : a < b2 ? -1 : 1;
    };
    var rcompareIdentifiers = (a, b2) => compareIdentifiers(b2, a);
    module2.exports = {
      compareIdentifiers,
      rcompareIdentifiers
    };
  }
});

// node_modules/semver/classes/semver.js
var require_semver = __commonJS({
  "node_modules/semver/classes/semver.js"(exports2, module2) {
    "use strict";
    var debug = require_debug();
    var { MAX_LENGTH, MAX_SAFE_INTEGER } = require_constants();
    var { safeRe: re2, t } = require_re();
    var parseOptions = require_parse_options();
    var { compareIdentifiers } = require_identifiers();
    var SemVer = class _SemVer {
      constructor(version2, options3) {
        options3 = parseOptions(options3);
        if (version2 instanceof _SemVer) {
          if (version2.loose === !!options3.loose && version2.includePrerelease === !!options3.includePrerelease) {
            return version2;
          } else {
            version2 = version2.version;
          }
        } else if (typeof version2 !== "string") {
          throw new TypeError(`Invalid version. Must be a string. Got type "${typeof version2}".`);
        }
        if (version2.length > MAX_LENGTH) {
          throw new TypeError(
            `version is longer than ${MAX_LENGTH} characters`
          );
        }
        debug("SemVer", version2, options3);
        this.options = options3;
        this.loose = !!options3.loose;
        this.includePrerelease = !!options3.includePrerelease;
        const m2 = version2.trim().match(options3.loose ? re2[t.LOOSE] : re2[t.FULL]);
        if (!m2) {
          throw new TypeError(`Invalid Version: ${version2}`);
        }
        this.raw = version2;
        this.major = +m2[1];
        this.minor = +m2[2];
        this.patch = +m2[3];
        if (this.major > MAX_SAFE_INTEGER || this.major < 0) {
          throw new TypeError("Invalid major version");
        }
        if (this.minor > MAX_SAFE_INTEGER || this.minor < 0) {
          throw new TypeError("Invalid minor version");
        }
        if (this.patch > MAX_SAFE_INTEGER || this.patch < 0) {
          throw new TypeError("Invalid patch version");
        }
        if (!m2[4]) {
          this.prerelease = [];
        } else {
          this.prerelease = m2[4].split(".").map((id) => {
            if (/^[0-9]+$/.test(id)) {
              const num = +id;
              if (num >= 0 && num < MAX_SAFE_INTEGER) {
                return num;
              }
            }
            return id;
          });
        }
        this.build = m2[5] ? m2[5].split(".") : [];
        this.format();
      }
      format() {
        this.version = `${this.major}.${this.minor}.${this.patch}`;
        if (this.prerelease.length) {
          this.version += `-${this.prerelease.join(".")}`;
        }
        return this.version;
      }
      toString() {
        return this.version;
      }
      compare(other) {
        debug("SemVer.compare", this.version, this.options, other);
        if (!(other instanceof _SemVer)) {
          if (typeof other === "string" && other === this.version) {
            return 0;
          }
          other = new _SemVer(other, this.options);
        }
        if (other.version === this.version) {
          return 0;
        }
        return this.compareMain(other) || this.comparePre(other);
      }
      compareMain(other) {
        if (!(other instanceof _SemVer)) {
          other = new _SemVer(other, this.options);
        }
        if (this.major < other.major) {
          return -1;
        }
        if (this.major > other.major) {
          return 1;
        }
        if (this.minor < other.minor) {
          return -1;
        }
        if (this.minor > other.minor) {
          return 1;
        }
        if (this.patch < other.patch) {
          return -1;
        }
        if (this.patch > other.patch) {
          return 1;
        }
        return 0;
      }
      comparePre(other) {
        if (!(other instanceof _SemVer)) {
          other = new _SemVer(other, this.options);
        }
        if (this.prerelease.length && !other.prerelease.length) {
          return -1;
        } else if (!this.prerelease.length && other.prerelease.length) {
          return 1;
        } else if (!this.prerelease.length && !other.prerelease.length) {
          return 0;
        }
        let i2 = 0;
        do {
          const a = this.prerelease[i2];
          const b2 = other.prerelease[i2];
          debug("prerelease compare", i2, a, b2);
          if (a === void 0 && b2 === void 0) {
            return 0;
          } else if (b2 === void 0) {
            return 1;
          } else if (a === void 0) {
            return -1;
          } else if (a === b2) {
            continue;
          } else {
            return compareIdentifiers(a, b2);
          }
        } while (++i2);
      }
      compareBuild(other) {
        if (!(other instanceof _SemVer)) {
          other = new _SemVer(other, this.options);
        }
        let i2 = 0;
        do {
          const a = this.build[i2];
          const b2 = other.build[i2];
          debug("build compare", i2, a, b2);
          if (a === void 0 && b2 === void 0) {
            return 0;
          } else if (b2 === void 0) {
            return 1;
          } else if (a === void 0) {
            return -1;
          } else if (a === b2) {
            continue;
          } else {
            return compareIdentifiers(a, b2);
          }
        } while (++i2);
      }
      // preminor will bump the version up to the next minor release, and immediately
      // down to pre-release. premajor and prepatch work the same way.
      inc(release2, identifier, identifierBase) {
        if (release2.startsWith("pre")) {
          if (!identifier && identifierBase === false) {
            throw new Error("invalid increment argument: identifier is empty");
          }
          if (identifier) {
            const match = `-${identifier}`.match(this.options.loose ? re2[t.PRERELEASELOOSE] : re2[t.PRERELEASE]);
            if (!match || match[1] !== identifier) {
              throw new Error(`invalid identifier: ${identifier}`);
            }
          }
        }
        switch (release2) {
          case "premajor":
            this.prerelease.length = 0;
            this.patch = 0;
            this.minor = 0;
            this.major++;
            this.inc("pre", identifier, identifierBase);
            break;
          case "preminor":
            this.prerelease.length = 0;
            this.patch = 0;
            this.minor++;
            this.inc("pre", identifier, identifierBase);
            break;
          case "prepatch":
            this.prerelease.length = 0;
            this.inc("patch", identifier, identifierBase);
            this.inc("pre", identifier, identifierBase);
            break;
          // If the input is a non-prerelease version, this acts the same as
          // prepatch.
          case "prerelease":
            if (this.prerelease.length === 0) {
              this.inc("patch", identifier, identifierBase);
            }
            this.inc("pre", identifier, identifierBase);
            break;
          case "release":
            if (this.prerelease.length === 0) {
              throw new Error(`version ${this.raw} is not a prerelease`);
            }
            this.prerelease.length = 0;
            break;
          case "major":
            if (this.minor !== 0 || this.patch !== 0 || this.prerelease.length === 0) {
              this.major++;
            }
            this.minor = 0;
            this.patch = 0;
            this.prerelease = [];
            break;
          case "minor":
            if (this.patch !== 0 || this.prerelease.length === 0) {
              this.minor++;
            }
            this.patch = 0;
            this.prerelease = [];
            break;
          case "patch":
            if (this.prerelease.length === 0) {
              this.patch++;
            }
            this.prerelease = [];
            break;
          // This probably shouldn't be used publicly.
          // 1.0.0 'pre' would become 1.0.0-0 which is the wrong direction.
          case "pre": {
            const base = Number(identifierBase) ? 1 : 0;
            if (this.prerelease.length === 0) {
              this.prerelease = [base];
            } else {
              let i2 = this.prerelease.length;
              while (--i2 >= 0) {
                if (typeof this.prerelease[i2] === "number") {
                  this.prerelease[i2]++;
                  i2 = -2;
                }
              }
              if (i2 === -1) {
                if (identifier === this.prerelease.join(".") && identifierBase === false) {
                  throw new Error("invalid increment argument: identifier already exists");
                }
                this.prerelease.push(base);
              }
            }
            if (identifier) {
              let prerelease = [identifier, base];
              if (identifierBase === false) {
                prerelease = [identifier];
              }
              if (compareIdentifiers(this.prerelease[0], identifier) === 0) {
                if (isNaN(this.prerelease[1])) {
                  this.prerelease = prerelease;
                }
              } else {
                this.prerelease = prerelease;
              }
            }
            break;
          }
          default:
            throw new Error(`invalid increment argument: ${release2}`);
        }
        this.raw = this.format();
        if (this.build.length) {
          this.raw += `+${this.build.join(".")}`;
        }
        return this;
      }
    };
    module2.exports = SemVer;
  }
});

// node_modules/semver/functions/compare.js
var require_compare = __commonJS({
  "node_modules/semver/functions/compare.js"(exports2, module2) {
    "use strict";
    var SemVer = require_semver();
    var compare3 = (a, b2, loose) => new SemVer(a, loose).compare(new SemVer(b2, loose));
    module2.exports = compare3;
  }
});

// node_modules/semver/functions/eq.js
var require_eq = __commonJS({
  "node_modules/semver/functions/eq.js"(exports2, module2) {
    "use strict";
    var compare3 = require_compare();
    var eq = (a, b2, loose) => compare3(a, b2, loose) === 0;
    module2.exports = eq;
  }
});

// node_modules/semver/functions/neq.js
var require_neq = __commonJS({
  "node_modules/semver/functions/neq.js"(exports2, module2) {
    "use strict";
    var compare3 = require_compare();
    var neq = (a, b2, loose) => compare3(a, b2, loose) !== 0;
    module2.exports = neq;
  }
});

// node_modules/semver/functions/gt.js
var require_gt = __commonJS({
  "node_modules/semver/functions/gt.js"(exports2, module2) {
    "use strict";
    var compare3 = require_compare();
    var gt = (a, b2, loose) => compare3(a, b2, loose) > 0;
    module2.exports = gt;
  }
});

// node_modules/semver/functions/gte.js
var require_gte = __commonJS({
  "node_modules/semver/functions/gte.js"(exports2, module2) {
    "use strict";
    var compare3 = require_compare();
    var gte = (a, b2, loose) => compare3(a, b2, loose) >= 0;
    module2.exports = gte;
  }
});

// node_modules/semver/functions/lt.js
var require_lt = __commonJS({
  "node_modules/semver/functions/lt.js"(exports2, module2) {
    "use strict";
    var compare3 = require_compare();
    var lt2 = (a, b2, loose) => compare3(a, b2, loose) < 0;
    module2.exports = lt2;
  }
});

// node_modules/semver/functions/lte.js
var require_lte = __commonJS({
  "node_modules/semver/functions/lte.js"(exports2, module2) {
    "use strict";
    var compare3 = require_compare();
    var lte = (a, b2, loose) => compare3(a, b2, loose) <= 0;
    module2.exports = lte;
  }
});

// node_modules/semver/functions/cmp.js
var require_cmp = __commonJS({
  "node_modules/semver/functions/cmp.js"(exports2, module2) {
    "use strict";
    var eq = require_eq();
    var neq = require_neq();
    var gt = require_gt();
    var gte = require_gte();
    var lt2 = require_lt();
    var lte = require_lte();
    var cmp = (a, op, b2, loose) => {
      switch (op) {
        case "===":
          if (typeof a === "object") {
            a = a.version;
          }
          if (typeof b2 === "object") {
            b2 = b2.version;
          }
          return a === b2;
        case "!==":
          if (typeof a === "object") {
            a = a.version;
          }
          if (typeof b2 === "object") {
            b2 = b2.version;
          }
          return a !== b2;
        case "":
        case "=":
        case "==":
          return eq(a, b2, loose);
        case "!=":
          return neq(a, b2, loose);
        case ">":
          return gt(a, b2, loose);
        case ">=":
          return gte(a, b2, loose);
        case "<":
          return lt2(a, b2, loose);
        case "<=":
          return lte(a, b2, loose);
        default:
          throw new TypeError(`Invalid operator: ${op}`);
      }
    };
    module2.exports = cmp;
  }
});

// node_modules/semver/classes/comparator.js
var require_comparator = __commonJS({
  "node_modules/semver/classes/comparator.js"(exports2, module2) {
    "use strict";
    var ANY = /* @__PURE__ */ Symbol("SemVer ANY");
    var Comparator = class _Comparator {
      static get ANY() {
        return ANY;
      }
      constructor(comp, options3) {
        options3 = parseOptions(options3);
        if (comp instanceof _Comparator) {
          if (comp.loose === !!options3.loose) {
            return comp;
          } else {
            comp = comp.value;
          }
        }
        comp = comp.trim().split(/\s+/).join(" ");
        debug("comparator", comp, options3);
        this.options = options3;
        this.loose = !!options3.loose;
        this.parse(comp);
        if (this.semver === ANY) {
          this.value = "";
        } else {
          this.value = this.operator + this.semver.version;
        }
        debug("comp", this);
      }
      parse(comp) {
        const r = this.options.loose ? re2[t.COMPARATORLOOSE] : re2[t.COMPARATOR];
        const m2 = comp.match(r);
        if (!m2) {
          throw new TypeError(`Invalid comparator: ${comp}`);
        }
        this.operator = m2[1] !== void 0 ? m2[1] : "";
        if (this.operator === "=") {
          this.operator = "";
        }
        if (!m2[2]) {
          this.semver = ANY;
        } else {
          this.semver = new SemVer(m2[2], this.options.loose);
        }
      }
      toString() {
        return this.value;
      }
      test(version2) {
        debug("Comparator.test", version2, this.options.loose);
        if (this.semver === ANY || version2 === ANY) {
          return true;
        }
        if (typeof version2 === "string") {
          try {
            version2 = new SemVer(version2, this.options);
          } catch (er) {
            return false;
          }
        }
        return cmp(version2, this.operator, this.semver, this.options);
      }
      intersects(comp, options3) {
        if (!(comp instanceof _Comparator)) {
          throw new TypeError("a Comparator is required");
        }
        if (this.operator === "") {
          if (this.value === "") {
            return true;
          }
          return new Range(comp.value, options3).test(this.value);
        } else if (comp.operator === "") {
          if (comp.value === "") {
            return true;
          }
          return new Range(this.value, options3).test(comp.semver);
        }
        options3 = parseOptions(options3);
        if (options3.includePrerelease && (this.value === "<0.0.0-0" || comp.value === "<0.0.0-0")) {
          return false;
        }
        if (!options3.includePrerelease && (this.value.startsWith("<0.0.0") || comp.value.startsWith("<0.0.0"))) {
          return false;
        }
        if (this.operator.startsWith(">") && comp.operator.startsWith(">")) {
          return true;
        }
        if (this.operator.startsWith("<") && comp.operator.startsWith("<")) {
          return true;
        }
        if (this.semver.version === comp.semver.version && this.operator.includes("=") && comp.operator.includes("=")) {
          return true;
        }
        if (cmp(this.semver, "<", comp.semver, options3) && this.operator.startsWith(">") && comp.operator.startsWith("<")) {
          return true;
        }
        if (cmp(this.semver, ">", comp.semver, options3) && this.operator.startsWith("<") && comp.operator.startsWith(">")) {
          return true;
        }
        return false;
      }
    };
    module2.exports = Comparator;
    var parseOptions = require_parse_options();
    var { safeRe: re2, t } = require_re();
    var cmp = require_cmp();
    var debug = require_debug();
    var SemVer = require_semver();
    var Range = require_range();
  }
});

// node_modules/semver/classes/range.js
var require_range = __commonJS({
  "node_modules/semver/classes/range.js"(exports2, module2) {
    "use strict";
    var SPACE_CHARACTERS = /\s+/g;
    var Range = class _Range {
      constructor(range, options3) {
        options3 = parseOptions(options3);
        if (range instanceof _Range) {
          if (range.loose === !!options3.loose && range.includePrerelease === !!options3.includePrerelease) {
            return range;
          } else {
            return new _Range(range.raw, options3);
          }
        }
        if (range instanceof Comparator) {
          this.raw = range.value;
          this.set = [[range]];
          this.formatted = void 0;
          return this;
        }
        this.options = options3;
        this.loose = !!options3.loose;
        this.includePrerelease = !!options3.includePrerelease;
        this.raw = range.trim().replace(SPACE_CHARACTERS, " ");
        this.set = this.raw.split("||").map((r) => this.parseRange(r.trim())).filter((c2) => c2.length);
        if (!this.set.length) {
          throw new TypeError(`Invalid SemVer Range: ${this.raw}`);
        }
        if (this.set.length > 1) {
          const first = this.set[0];
          this.set = this.set.filter((c2) => !isNullSet(c2[0]));
          if (this.set.length === 0) {
            this.set = [first];
          } else if (this.set.length > 1) {
            for (const c2 of this.set) {
              if (c2.length === 1 && isAny(c2[0])) {
                this.set = [c2];
                break;
              }
            }
          }
        }
        this.formatted = void 0;
      }
      get range() {
        if (this.formatted === void 0) {
          this.formatted = "";
          for (let i2 = 0; i2 < this.set.length; i2++) {
            if (i2 > 0) {
              this.formatted += "||";
            }
            const comps = this.set[i2];
            for (let k2 = 0; k2 < comps.length; k2++) {
              if (k2 > 0) {
                this.formatted += " ";
              }
              this.formatted += comps[k2].toString().trim();
            }
          }
        }
        return this.formatted;
      }
      format() {
        return this.range;
      }
      toString() {
        return this.range;
      }
      parseRange(range) {
        const memoOpts = (this.options.includePrerelease && FLAG_INCLUDE_PRERELEASE) | (this.options.loose && FLAG_LOOSE);
        const memoKey = memoOpts + ":" + range;
        const cached = cache.get(memoKey);
        if (cached) {
          return cached;
        }
        const loose = this.options.loose;
        const hr = loose ? re2[t.HYPHENRANGELOOSE] : re2[t.HYPHENRANGE];
        range = range.replace(hr, hyphenReplace(this.options.includePrerelease));
        debug("hyphen replace", range);
        range = range.replace(re2[t.COMPARATORTRIM], comparatorTrimReplace);
        debug("comparator trim", range);
        range = range.replace(re2[t.TILDETRIM], tildeTrimReplace);
        debug("tilde trim", range);
        range = range.replace(re2[t.CARETTRIM], caretTrimReplace);
        debug("caret trim", range);
        let rangeList = range.split(" ").map((comp) => parseComparator(comp, this.options)).join(" ").split(/\s+/).map((comp) => replaceGTE0(comp, this.options));
        if (loose) {
          rangeList = rangeList.filter((comp) => {
            debug("loose invalid filter", comp, this.options);
            return !!comp.match(re2[t.COMPARATORLOOSE]);
          });
        }
        debug("range list", rangeList);
        const rangeMap = /* @__PURE__ */ new Map();
        const comparators = rangeList.map((comp) => new Comparator(comp, this.options));
        for (const comp of comparators) {
          if (isNullSet(comp)) {
            return [comp];
          }
          rangeMap.set(comp.value, comp);
        }
        if (rangeMap.size > 1 && rangeMap.has("")) {
          rangeMap.delete("");
        }
        const result = [...rangeMap.values()];
        cache.set(memoKey, result);
        return result;
      }
      intersects(range, options3) {
        if (!(range instanceof _Range)) {
          throw new TypeError("a Range is required");
        }
        return this.set.some((thisComparators) => {
          return isSatisfiable(thisComparators, options3) && range.set.some((rangeComparators) => {
            return isSatisfiable(rangeComparators, options3) && thisComparators.every((thisComparator) => {
              return rangeComparators.every((rangeComparator) => {
                return thisComparator.intersects(rangeComparator, options3);
              });
            });
          });
        });
      }
      // if ANY of the sets match ALL of its comparators, then pass
      test(version2) {
        if (!version2) {
          return false;
        }
        if (typeof version2 === "string") {
          try {
            version2 = new SemVer(version2, this.options);
          } catch (er) {
            return false;
          }
        }
        for (let i2 = 0; i2 < this.set.length; i2++) {
          if (testSet(this.set[i2], version2, this.options)) {
            return true;
          }
        }
        return false;
      }
    };
    module2.exports = Range;
    var LRU = require_lrucache();
    var cache = new LRU();
    var parseOptions = require_parse_options();
    var Comparator = require_comparator();
    var debug = require_debug();
    var SemVer = require_semver();
    var {
      safeRe: re2,
      t,
      comparatorTrimReplace,
      tildeTrimReplace,
      caretTrimReplace
    } = require_re();
    var { FLAG_INCLUDE_PRERELEASE, FLAG_LOOSE } = require_constants();
    var isNullSet = (c2) => c2.value === "<0.0.0-0";
    var isAny = (c2) => c2.value === "";
    var isSatisfiable = (comparators, options3) => {
      let result = true;
      const remainingComparators = comparators.slice();
      let testComparator = remainingComparators.pop();
      while (result && remainingComparators.length) {
        result = remainingComparators.every((otherComparator) => {
          return testComparator.intersects(otherComparator, options3);
        });
        testComparator = remainingComparators.pop();
      }
      return result;
    };
    var parseComparator = (comp, options3) => {
      comp = comp.replace(re2[t.BUILD], "");
      debug("comp", comp, options3);
      comp = replaceCarets(comp, options3);
      debug("caret", comp);
      comp = replaceTildes(comp, options3);
      debug("tildes", comp);
      comp = replaceXRanges(comp, options3);
      debug("xrange", comp);
      comp = replaceStars(comp, options3);
      debug("stars", comp);
      return comp;
    };
    var isX = (id) => !id || id.toLowerCase() === "x" || id === "*";
    var replaceTildes = (comp, options3) => {
      return comp.trim().split(/\s+/).map((c2) => replaceTilde(c2, options3)).join(" ");
    };
    var replaceTilde = (comp, options3) => {
      const r = options3.loose ? re2[t.TILDELOOSE] : re2[t.TILDE];
      return comp.replace(r, (_2, M2, m2, p2, pr) => {
        debug("tilde", comp, _2, M2, m2, p2, pr);
        let ret;
        if (isX(M2)) {
          ret = "";
        } else if (isX(m2)) {
          ret = `>=${M2}.0.0 <${+M2 + 1}.0.0-0`;
        } else if (isX(p2)) {
          ret = `>=${M2}.${m2}.0 <${M2}.${+m2 + 1}.0-0`;
        } else if (pr) {
          debug("replaceTilde pr", pr);
          ret = `>=${M2}.${m2}.${p2}-${pr} <${M2}.${+m2 + 1}.0-0`;
        } else {
          ret = `>=${M2}.${m2}.${p2} <${M2}.${+m2 + 1}.0-0`;
        }
        debug("tilde return", ret);
        return ret;
      });
    };
    var replaceCarets = (comp, options3) => {
      return comp.trim().split(/\s+/).map((c2) => replaceCaret(c2, options3)).join(" ");
    };
    var replaceCaret = (comp, options3) => {
      debug("caret", comp, options3);
      const r = options3.loose ? re2[t.CARETLOOSE] : re2[t.CARET];
      const z2 = options3.includePrerelease ? "-0" : "";
      return comp.replace(r, (_2, M2, m2, p2, pr) => {
        debug("caret", comp, _2, M2, m2, p2, pr);
        let ret;
        if (isX(M2)) {
          ret = "";
        } else if (isX(m2)) {
          ret = `>=${M2}.0.0${z2} <${+M2 + 1}.0.0-0`;
        } else if (isX(p2)) {
          if (M2 === "0") {
            ret = `>=${M2}.${m2}.0${z2} <${M2}.${+m2 + 1}.0-0`;
          } else {
            ret = `>=${M2}.${m2}.0${z2} <${+M2 + 1}.0.0-0`;
          }
        } else if (pr) {
          debug("replaceCaret pr", pr);
          if (M2 === "0") {
            if (m2 === "0") {
              ret = `>=${M2}.${m2}.${p2}-${pr} <${M2}.${m2}.${+p2 + 1}-0`;
            } else {
              ret = `>=${M2}.${m2}.${p2}-${pr} <${M2}.${+m2 + 1}.0-0`;
            }
          } else {
            ret = `>=${M2}.${m2}.${p2}-${pr} <${+M2 + 1}.0.0-0`;
          }
        } else {
          debug("no pr");
          if (M2 === "0") {
            if (m2 === "0") {
              ret = `>=${M2}.${m2}.${p2}${z2} <${M2}.${m2}.${+p2 + 1}-0`;
            } else {
              ret = `>=${M2}.${m2}.${p2}${z2} <${M2}.${+m2 + 1}.0-0`;
            }
          } else {
            ret = `>=${M2}.${m2}.${p2} <${+M2 + 1}.0.0-0`;
          }
        }
        debug("caret return", ret);
        return ret;
      });
    };
    var replaceXRanges = (comp, options3) => {
      debug("replaceXRanges", comp, options3);
      return comp.split(/\s+/).map((c2) => replaceXRange(c2, options3)).join(" ");
    };
    var replaceXRange = (comp, options3) => {
      comp = comp.trim();
      const r = options3.loose ? re2[t.XRANGELOOSE] : re2[t.XRANGE];
      return comp.replace(r, (ret, gtlt, M2, m2, p2, pr) => {
        debug("xRange", comp, ret, gtlt, M2, m2, p2, pr);
        const xM = isX(M2);
        const xm = xM || isX(m2);
        const xp = xm || isX(p2);
        const anyX = xp;
        if (gtlt === "=" && anyX) {
          gtlt = "";
        }
        pr = options3.includePrerelease ? "-0" : "";
        if (xM) {
          if (gtlt === ">" || gtlt === "<") {
            ret = "<0.0.0-0";
          } else {
            ret = "*";
          }
        } else if (gtlt && anyX) {
          if (xm) {
            m2 = 0;
          }
          p2 = 0;
          if (gtlt === ">") {
            gtlt = ">=";
            if (xm) {
              M2 = +M2 + 1;
              m2 = 0;
              p2 = 0;
            } else {
              m2 = +m2 + 1;
              p2 = 0;
            }
          } else if (gtlt === "<=") {
            gtlt = "<";
            if (xm) {
              M2 = +M2 + 1;
            } else {
              m2 = +m2 + 1;
            }
          }
          if (gtlt === "<") {
            pr = "-0";
          }
          ret = `${gtlt + M2}.${m2}.${p2}${pr}`;
        } else if (xm) {
          ret = `>=${M2}.0.0${pr} <${+M2 + 1}.0.0-0`;
        } else if (xp) {
          ret = `>=${M2}.${m2}.0${pr} <${M2}.${+m2 + 1}.0-0`;
        }
        debug("xRange return", ret);
        return ret;
      });
    };
    var replaceStars = (comp, options3) => {
      debug("replaceStars", comp, options3);
      return comp.trim().replace(re2[t.STAR], "");
    };
    var replaceGTE0 = (comp, options3) => {
      debug("replaceGTE0", comp, options3);
      return comp.trim().replace(re2[options3.includePrerelease ? t.GTE0PRE : t.GTE0], "");
    };
    var hyphenReplace = (incPr) => ($0, from, fM, fm, fp, fpr, fb, to, tM, tm, tp, tpr) => {
      if (isX(fM)) {
        from = "";
      } else if (isX(fm)) {
        from = `>=${fM}.0.0${incPr ? "-0" : ""}`;
      } else if (isX(fp)) {
        from = `>=${fM}.${fm}.0${incPr ? "-0" : ""}`;
      } else if (fpr) {
        from = `>=${from}`;
      } else {
        from = `>=${from}${incPr ? "-0" : ""}`;
      }
      if (isX(tM)) {
        to = "";
      } else if (isX(tm)) {
        to = `<${+tM + 1}.0.0-0`;
      } else if (isX(tp)) {
        to = `<${tM}.${+tm + 1}.0-0`;
      } else if (tpr) {
        to = `<=${tM}.${tm}.${tp}-${tpr}`;
      } else if (incPr) {
        to = `<${tM}.${tm}.${+tp + 1}-0`;
      } else {
        to = `<=${to}`;
      }
      return `${from} ${to}`.trim();
    };
    var testSet = (set, version2, options3) => {
      for (let i2 = 0; i2 < set.length; i2++) {
        if (!set[i2].test(version2)) {
          return false;
        }
      }
      if (version2.prerelease.length && !options3.includePrerelease) {
        for (let i2 = 0; i2 < set.length; i2++) {
          debug(set[i2].semver);
          if (set[i2].semver === Comparator.ANY) {
            continue;
          }
          if (set[i2].semver.prerelease.length > 0) {
            const allowed = set[i2].semver;
            if (allowed.major === version2.major && allowed.minor === version2.minor && allowed.patch === version2.patch) {
              return true;
            }
          }
        }
        return false;
      }
      return true;
    };
  }
});

// node_modules/semver/functions/satisfies.js
var require_satisfies = __commonJS({
  "node_modules/semver/functions/satisfies.js"(exports2, module2) {
    "use strict";
    var Range = require_range();
    var satisfies2 = (version2, range, options3) => {
      try {
        range = new Range(range, options3);
      } catch (er) {
        return false;
      }
      return range.test(version2);
    };
    module2.exports = satisfies2;
  }
});

// node_modules/pend/index.js
var require_pend = __commonJS({
  "node_modules/pend/index.js"(exports2, module2) {
    module2.exports = Pend;
    function Pend() {
      this.pending = 0;
      this.max = Infinity;
      this.listeners = [];
      this.waiting = [];
      this.error = null;
    }
    Pend.prototype.go = function(fn) {
      if (this.pending < this.max) {
        pendGo(this, fn);
      } else {
        this.waiting.push(fn);
      }
    };
    Pend.prototype.wait = function(cb) {
      if (this.pending === 0) {
        cb(this.error);
      } else {
        this.listeners.push(cb);
      }
    };
    Pend.prototype.hold = function() {
      return pendHold(this);
    };
    function pendHold(self) {
      self.pending += 1;
      var called = false;
      return onCb;
      function onCb(err) {
        if (called) throw new Error("callback called twice");
        called = true;
        self.error = self.error || err;
        self.pending -= 1;
        if (self.waiting.length > 0 && self.pending < self.max) {
          pendGo(self, self.waiting.shift());
        } else if (self.pending === 0) {
          var listeners = self.listeners;
          self.listeners = [];
          listeners.forEach(cbListener);
        }
      }
      function cbListener(listener) {
        listener(self.error);
      }
    }
    function pendGo(self, fn) {
      fn(pendHold(self));
    }
  }
});

// node_modules/yauzl/fd-slicer.js
var require_fd_slicer = __commonJS({
  "node_modules/yauzl/fd-slicer.js"(exports2) {
    var fs = require("fs");
    var util = require("util");
    var stream = require("stream");
    var Readable = stream.Readable;
    var PassThrough = stream.PassThrough;
    var Pend = require_pend();
    var EventEmitter = require("events").EventEmitter;
    exports2.BufferSlicer = BufferSlicer;
    exports2.FdSlicer = FdSlicer;
    util.inherits(FdSlicer, EventEmitter);
    function FdSlicer(fd) {
      EventEmitter.call(this);
      this.fd = fd;
      this.pend = new Pend();
      this.pend.max = 1;
      this.refCount = 0;
    }
    FdSlicer.prototype.read = function(buffer2, offset2, length, position, callback) {
      var self = this;
      self.pend.go(function(cb) {
        fs.read(self.fd, buffer2, offset2, length, position, function(err, bytesRead, buffer3) {
          cb();
          callback(err, bytesRead, buffer3);
        });
      });
    };
    FdSlicer.prototype.createReadStream = function(options3) {
      return new ReadStream(this, options3);
    };
    FdSlicer.prototype.ref = function() {
      this.refCount += 1;
    };
    FdSlicer.prototype.unref = function() {
      var self = this;
      self.refCount -= 1;
      if (self.refCount < 0) throw new Error("invalid unref");
      if (self.refCount > 0) return;
      fs.close(self.fd, onCloseDone);
      function onCloseDone(err) {
        if (err) {
          self.emit("error", err);
        } else {
          self.emit("close");
        }
      }
    };
    util.inherits(ReadStream, Readable);
    function ReadStream(context, options3) {
      options3 = options3 || {};
      Readable.call(this, options3);
      this.context = context;
      this.context.ref();
      this.start = options3.start || 0;
      this.endOffset = options3.end;
      this.pos = this.start;
    }
    ReadStream.prototype._read = function(n2) {
      var self = this;
      var toRead = Math.min(self._readableState.highWaterMark, n2);
      if (self.endOffset != null) {
        toRead = Math.min(toRead, self.endOffset - self.pos);
      }
      if (toRead <= 0) {
        self.push(null);
        this._cleanup();
        return;
      }
      self.context.pend.go(function(cb) {
        var buffer2 = Buffer.allocUnsafe(toRead);
        fs.read(self.context.fd, buffer2, 0, toRead, self.pos, function(err, bytesRead) {
          if (err) {
            self.destroy(err);
          } else if (bytesRead === 0) {
            self.push(null);
            self._cleanup();
          } else {
            self.pos += bytesRead;
            self.push(buffer2.slice(0, bytesRead));
          }
          cb();
        });
      });
    };
    ReadStream.prototype._destroy = function(err, cb) {
      this._cleanup();
      cb(err);
    };
    ReadStream.prototype._cleanup = function() {
      if (this.context != null) {
        this.context.unref();
        this.context = null;
      }
    };
    util.inherits(BufferSlicer, EventEmitter);
    function BufferSlicer(buffer2) {
      EventEmitter.call(this);
      this.refCount = 0;
      this.buffer = buffer2;
    }
    BufferSlicer.prototype.read = function(buffer2, offset2, length, position, callback) {
      if (!(0 <= offset2 && offset2 <= buffer2.length)) throw new RangeError("offset outside buffer: 0 <= " + offset2 + " <= " + buffer2.length);
      if (position < 0) throw new RangeError("position is negative: " + position);
      if (offset2 + length > buffer2.length) {
        length = buffer2.length - offset2;
      }
      if (position + length > this.buffer.length) {
        length = this.buffer.length - position;
      }
      if (length <= 0) {
        setImmediate(function() {
          callback(null, 0);
        });
        return;
      }
      this.buffer.copy(buffer2, offset2, position, position + length);
      setImmediate(function() {
        callback(null, length);
      });
    };
    BufferSlicer.prototype.createReadStream = function(options3) {
      options3 = options3 || {};
      var readStream = new PassThrough(options3);
      readStream.start = options3.start || 0;
      readStream.endOffset = options3.end;
      readStream.pos = readStream.endOffset || this.buffer.length;
      var entireSlice = this.buffer.slice(readStream.start, readStream.pos);
      var maxChunkSize = 65536;
      var offset2 = 0;
      while (true) {
        var nextOffset = offset2 + maxChunkSize;
        if (nextOffset >= entireSlice.length) {
          if (offset2 < entireSlice.length) {
            readStream.write(entireSlice.slice(offset2, entireSlice.length));
          }
          break;
        }
        readStream.write(entireSlice.slice(offset2, nextOffset));
        offset2 = nextOffset;
      }
      readStream.end();
      return readStream;
    };
    BufferSlicer.prototype.ref = function() {
      this.refCount += 1;
    };
    BufferSlicer.prototype.unref = function() {
      this.refCount -= 1;
      if (this.refCount < 0) {
        throw new Error("invalid unref");
      }
    };
  }
});

// node_modules/yauzl/crc32.js
var require_crc32 = __commonJS({
  "node_modules/yauzl/crc32.js"(exports2, module2) {
    var CRC_TABLE = new Int32Array([
      0,
      1996959894,
      3993919788,
      2567524794,
      124634137,
      1886057615,
      3915621685,
      2657392035,
      249268274,
      2044508324,
      3772115230,
      2547177864,
      162941995,
      2125561021,
      3887607047,
      2428444049,
      498536548,
      1789927666,
      4089016648,
      2227061214,
      450548861,
      1843258603,
      4107580753,
      2211677639,
      325883990,
      1684777152,
      4251122042,
      2321926636,
      335633487,
      1661365465,
      4195302755,
      2366115317,
      997073096,
      1281953886,
      3579855332,
      2724688242,
      1006888145,
      1258607687,
      3524101629,
      2768942443,
      901097722,
      1119000684,
      3686517206,
      2898065728,
      853044451,
      1172266101,
      3705015759,
      2882616665,
      651767980,
      1373503546,
      3369554304,
      3218104598,
      565507253,
      1454621731,
      3485111705,
      3099436303,
      671266974,
      1594198024,
      3322730930,
      2970347812,
      795835527,
      1483230225,
      3244367275,
      3060149565,
      1994146192,
      31158534,
      2563907772,
      4023717930,
      1907459465,
      112637215,
      2680153253,
      3904427059,
      2013776290,
      251722036,
      2517215374,
      3775830040,
      2137656763,
      141376813,
      2439277719,
      3865271297,
      1802195444,
      476864866,
      2238001368,
      4066508878,
      1812370925,
      453092731,
      2181625025,
      4111451223,
      1706088902,
      314042704,
      2344532202,
      4240017532,
      1658658271,
      366619977,
      2362670323,
      4224994405,
      1303535960,
      984961486,
      2747007092,
      3569037538,
      1256170817,
      1037604311,
      2765210733,
      3554079995,
      1131014506,
      879679996,
      2909243462,
      3663771856,
      1141124467,
      855842277,
      2852801631,
      3708648649,
      1342533948,
      654459306,
      3188396048,
      3373015174,
      1466479909,
      544179635,
      3110523913,
      3462522015,
      1591671054,
      702138776,
      2966460450,
      3352799412,
      1504918807,
      783551873,
      3082640443,
      3233442989,
      3988292384,
      2596254646,
      62317068,
      1957810842,
      3939845945,
      2647816111,
      81470997,
      1943803523,
      3814918930,
      2489596804,
      225274430,
      2053790376,
      3826175755,
      2466906013,
      167816743,
      2097651377,
      4027552580,
      2265490386,
      503444072,
      1762050814,
      4150417245,
      2154129355,
      426522225,
      1852507879,
      4275313526,
      2312317920,
      282753626,
      1742555852,
      4189708143,
      2394877945,
      397917763,
      1622183637,
      3604390888,
      2714866558,
      953729732,
      1340076626,
      3518719985,
      2797360999,
      1068828381,
      1219638859,
      3624741850,
      2936675148,
      906185462,
      1090812512,
      3747672003,
      2825379669,
      829329135,
      1181335161,
      3412177804,
      3160834842,
      628085408,
      1382605366,
      3423369109,
      3138078467,
      570562233,
      1426400815,
      3317316542,
      2998733608,
      733239954,
      1555261956,
      3268935591,
      3050360625,
      752459403,
      1541320221,
      2607071920,
      3965973030,
      1969922972,
      40735498,
      2617837225,
      3943577151,
      1913087877,
      83908371,
      2512341634,
      3803740692,
      2075208622,
      213261112,
      2463272603,
      3855990285,
      2094854071,
      198958881,
      2262029012,
      4057260610,
      1759359992,
      534414190,
      2176718541,
      4139329115,
      1873836001,
      414664567,
      2282248934,
      4279200368,
      1711684554,
      285281116,
      2405801727,
      4167216745,
      1634467795,
      376229701,
      2685067896,
      3608007406,
      1308918612,
      956543938,
      2808555105,
      3495958263,
      1231636301,
      1047427035,
      2932959818,
      3654703836,
      1088359270,
      936918e3,
      2847714899,
      3736837829,
      1202900863,
      817233897,
      3183342108,
      3401237130,
      1404277552,
      615818150,
      3134207493,
      3453421203,
      1423857449,
      601450431,
      3009837614,
      3294710456,
      1567103746,
      711928724,
      3020668471,
      3272380065,
      1510334235,
      755167117
    ]);
    function crc322(buf) {
      let crc = -1;
      for (let x2 of buf) {
        crc = CRC_TABLE[(crc ^ x2) & 255] ^ crc >>> 8;
      }
      return (crc ^ -1) >>> 0;
    }
    module2.exports = crc322;
  }
});

// node_modules/yauzl/index.js
var require_yauzl = __commonJS({
  "node_modules/yauzl/index.js"(exports2) {
    var fs = require("fs");
    var zlib = require("zlib");
    var fd_slicer = require_fd_slicer();
    var util = require("util");
    var EventEmitter = require("events").EventEmitter;
    var Transform = require("stream").Transform;
    var PassThrough = require("stream").PassThrough;
    var Writable = require("stream").Writable;
    var crc322 = typeof zlib.crc32 === "function" ? zlib.crc32 : require_crc32();
    exports2.open = open;
    exports2.fromFd = fromFd;
    exports2.fromBuffer = fromBuffer;
    exports2.fromRandomAccessReader = fromRandomAccessReader;
    exports2.openPromise = openPromise;
    exports2.fromFdPromise = fromFdPromise;
    exports2.fromBufferPromise = fromBufferPromise;
    exports2.fromRandomAccessReaderPromise = fromRandomAccessReaderPromise;
    exports2.dosDateTimeToDate = dosDateTimeToDate;
    exports2.getFileNameLowLevel = getFileNameLowLevel;
    exports2.validateFileName = validateFileName;
    exports2.parseExtraFields = parseExtraFields;
    exports2.ZipFile = ZipFile;
    exports2.Entry = Entry;
    exports2.LocalFileHeader = LocalFileHeader;
    exports2.RandomAccessReader = RandomAccessReader;
    function openPromise(path, options3) {
      return new Promise((resolve2, reject) => {
        open(path, { ...options3, lazyEntries: true }, function(err, zipfile) {
          if (err) return reject(err);
          resolve2(zipfile);
        });
      });
    }
    function fromFdPromise(fd, options3) {
      return new Promise((resolve2, reject) => {
        fromFd(fd, { ...options3, lazyEntries: true }, function(err, zipfile) {
          if (err) return reject(err);
          resolve2(zipfile);
        });
      });
    }
    function fromBufferPromise(buffer2, options3) {
      return new Promise((resolve2, reject) => {
        fromBuffer(buffer2, { ...options3, lazyEntries: true }, function(err, zipfile) {
          if (err) return reject(err);
          resolve2(zipfile);
        });
      });
    }
    function fromRandomAccessReaderPromise(reader, totalSize, options3) {
      return new Promise((resolve2, reject) => {
        fromRandomAccessReader(reader, totalSize, { ...options3, lazyEntries: true }, function(err, zipfile) {
          if (err) return reject(err);
          resolve2(zipfile);
        });
      });
    }
    function open(path, options3, callback) {
      if (typeof options3 === "function") {
        callback = options3;
        options3 = null;
      }
      if (options3 == null) options3 = {};
      if (options3.autoClose == null) options3.autoClose = true;
      if (options3.lazyEntries == null) options3.lazyEntries = false;
      if (options3.decodeStrings == null) options3.decodeStrings = true;
      if (options3.validateEntrySizes == null) options3.validateEntrySizes = true;
      if (options3.strictFileNames == null) options3.strictFileNames = false;
      if (callback == null) callback = defaultCallback;
      fs.open(path, "r", function(err, fd) {
        if (err) return callback(err);
        fromFd(fd, options3, function(err2, zipfile) {
          if (err2) fs.close(fd, defaultCallback);
          callback(err2, zipfile);
        });
      });
    }
    function fromFd(fd, options3, callback) {
      if (typeof options3 === "function") {
        callback = options3;
        options3 = null;
      }
      if (options3 == null) options3 = {};
      if (options3.autoClose == null) options3.autoClose = false;
      if (options3.lazyEntries == null) options3.lazyEntries = false;
      if (options3.decodeStrings == null) options3.decodeStrings = true;
      if (options3.validateEntrySizes == null) options3.validateEntrySizes = true;
      if (options3.strictFileNames == null) options3.strictFileNames = false;
      if (callback == null) callback = defaultCallback;
      fs.fstat(fd, function(err, stats) {
        if (err) return callback(err);
        var reader = new fd_slicer.FdSlicer(fd);
        fromRandomAccessReader(reader, stats.size, options3, callback);
      });
    }
    function fromBuffer(buffer2, options3, callback) {
      if (typeof options3 === "function") {
        callback = options3;
        options3 = null;
      }
      if (options3 == null) options3 = {};
      options3.autoClose = false;
      if (options3.lazyEntries == null) options3.lazyEntries = false;
      if (options3.decodeStrings == null) options3.decodeStrings = true;
      if (options3.validateEntrySizes == null) options3.validateEntrySizes = true;
      if (options3.strictFileNames == null) options3.strictFileNames = false;
      var reader = new fd_slicer.BufferSlicer(buffer2);
      fromRandomAccessReader(reader, buffer2.length, options3, callback);
    }
    function fromRandomAccessReader(reader, totalSize, options3, callback) {
      if (typeof options3 === "function") {
        callback = options3;
        options3 = null;
      }
      if (options3 == null) options3 = {};
      if (options3.autoClose == null) options3.autoClose = true;
      if (options3.lazyEntries == null) options3.lazyEntries = false;
      if (options3.decodeStrings == null) options3.decodeStrings = true;
      var decodeStrings = !!options3.decodeStrings;
      if (options3.validateEntrySizes == null) options3.validateEntrySizes = true;
      if (options3.strictFileNames == null) options3.strictFileNames = false;
      if (callback == null) callback = defaultCallback;
      if (typeof totalSize !== "number") throw new Error("expected totalSize parameter to be a number");
      if (totalSize > Number.MAX_SAFE_INTEGER) {
        throw new Error("zip file too large. only file sizes up to 2^52 are supported due to JavaScript's Number type being an IEEE 754 double.");
      }
      reader.ref();
      var eocdrWithoutCommentSize = 22;
      var zip64EocdlSize = 20;
      var maxCommentSize = 65535;
      var bufferSize = Math.min(zip64EocdlSize + eocdrWithoutCommentSize + maxCommentSize, totalSize);
      var buffer2 = newBuffer(bufferSize);
      var bufferReadStart = totalSize - buffer2.length;
      readAndAssertNoEof(reader, buffer2, 0, bufferSize, bufferReadStart, function(err) {
        if (err) return callback(err);
        for (var i2 = bufferSize - eocdrWithoutCommentSize; i2 >= 0; i2 -= 1) {
          if (buffer2.readUInt32LE(i2) !== 101010256) continue;
          var eocdrBuffer = buffer2.subarray(i2);
          var diskNumber = eocdrBuffer.readUInt16LE(4);
          var entryCount = eocdrBuffer.readUInt16LE(10);
          var centralDirectoryOffset = eocdrBuffer.readUInt32LE(16);
          var commentLength = eocdrBuffer.readUInt16LE(20);
          var expectedCommentLength = eocdrBuffer.length - eocdrWithoutCommentSize;
          if (commentLength !== expectedCommentLength) {
            return callback(new Error("Invalid comment length. Expected: " + expectedCommentLength + ". Found: " + commentLength + ". Are there extra bytes at the end of the file? Or is the end of central dir signature `PK\u263A\u263B` in the comment?"));
          }
          var comment = decodeStrings ? decodeBuffer(eocdrBuffer.subarray(22), false) : eocdrBuffer.subarray(22);
          if (i2 - zip64EocdlSize >= 0 && buffer2.readUInt32LE(i2 - zip64EocdlSize) === 117853008) {
            var zip64EocdlBuffer = buffer2.subarray(i2 - zip64EocdlSize, i2 - zip64EocdlSize + zip64EocdlSize);
            var zip64EocdrOffset = readUInt64LE(zip64EocdlBuffer, 8);
            var zip64EocdrBuffer = newBuffer(56);
            return readAndAssertNoEof(reader, zip64EocdrBuffer, 0, zip64EocdrBuffer.length, zip64EocdrOffset, function(err2) {
              if (err2) return callback(err2);
              if (zip64EocdrBuffer.readUInt32LE(0) !== 101075792) {
                return callback(new Error("invalid zip64 end of central directory record signature"));
              }
              diskNumber = zip64EocdrBuffer.readUInt32LE(16);
              if (diskNumber !== 0) {
                return callback(new Error("multi-disk zip files are not supported: found disk number: " + diskNumber));
              }
              entryCount = readUInt64LE(zip64EocdrBuffer, 32);
              centralDirectoryOffset = readUInt64LE(zip64EocdrBuffer, 48);
              return callback(null, new ZipFile(reader, centralDirectoryOffset, totalSize, entryCount, comment, options3.autoClose, options3.lazyEntries, decodeStrings, options3.validateEntrySizes, options3.strictFileNames));
            });
          }
          if (diskNumber !== 0) {
            return callback(new Error("multi-disk zip files are not supported: found disk number: " + diskNumber));
          }
          return callback(null, new ZipFile(reader, centralDirectoryOffset, totalSize, entryCount, comment, options3.autoClose, options3.lazyEntries, decodeStrings, options3.validateEntrySizes, options3.strictFileNames));
        }
        callback(new Error("End of central directory record signature not found. Either not a zip file, or file is truncated."));
      });
    }
    util.inherits(ZipFile, EventEmitter);
    function ZipFile(reader, centralDirectoryOffset, fileSize, entryCount, comment, autoClose, lazyEntries, decodeStrings, validateEntrySizes, strictFileNames) {
      var self = this;
      EventEmitter.call(self);
      self.reader = reader;
      self.reader.on("error", function(err) {
        emitError(self, err);
      });
      self.reader.once("close", function() {
        self.emit("close");
      });
      self.readEntryCursor = centralDirectoryOffset;
      self.fileSize = fileSize;
      self.entryCount = entryCount;
      self.comment = comment;
      self.entriesRead = 0;
      self.autoClose = !!autoClose;
      self.lazyEntries = !!lazyEntries;
      self.decodeStrings = !!decodeStrings;
      self.validateEntrySizes = !!validateEntrySizes;
      self.strictFileNames = !!strictFileNames;
      self.isOpen = true;
      self.emittedError = false;
      self.hasEachEntryBeenCalled = false;
      if (!self.lazyEntries) self._readEntry();
    }
    ZipFile.prototype.close = function() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.reader.unref();
    };
    function emitErrorAndAutoClose(self, err) {
      if (self.autoClose) self.close();
      emitError(self, err);
    }
    function emitError(self, err) {
      if (self.emittedError) return;
      self.emittedError = true;
      self.emit("error", err);
    }
    ZipFile.prototype.readEntry = function() {
      if (!this.lazyEntries) throw new Error("readEntry() called without lazyEntries:true");
      this._readEntry();
    };
    ZipFile.prototype._readEntry = function() {
      var self = this;
      if (self.entryCount === self.entriesRead) {
        setImmediate(function() {
          if (self.autoClose) self.close();
          if (self.emittedError) return;
          self.emit("end");
        });
        return;
      }
      if (self.emittedError) return;
      var buffer2 = newBuffer(46);
      readAndAssertNoEof(self.reader, buffer2, 0, buffer2.length, self.readEntryCursor, function(err) {
        if (err) return emitErrorAndAutoClose(self, err);
        if (self.emittedError) return;
        var entry = new Entry();
        var signature = buffer2.readUInt32LE(0);
        if (signature !== 33639248) return emitErrorAndAutoClose(self, new Error("invalid central directory file header signature: 0x" + signature.toString(16)));
        entry.versionMadeBy = buffer2.readUInt16LE(4);
        entry.versionNeededToExtract = buffer2.readUInt16LE(6);
        entry.generalPurposeBitFlag = buffer2.readUInt16LE(8);
        entry.compressionMethod = buffer2.readUInt16LE(10);
        entry.lastModFileTime = buffer2.readUInt16LE(12);
        entry.lastModFileDate = buffer2.readUInt16LE(14);
        entry.crc32 = buffer2.readUInt32LE(16);
        entry.compressedSize = buffer2.readUInt32LE(20);
        entry.uncompressedSize = buffer2.readUInt32LE(24);
        entry.fileNameLength = buffer2.readUInt16LE(28);
        entry.extraFieldLength = buffer2.readUInt16LE(30);
        entry.fileCommentLength = buffer2.readUInt16LE(32);
        entry.internalFileAttributes = buffer2.readUInt16LE(36);
        entry.externalFileAttributes = buffer2.readUInt32LE(38);
        entry.relativeOffsetOfLocalHeader = buffer2.readUInt32LE(42);
        if (entry.generalPurposeBitFlag & 64) return emitErrorAndAutoClose(self, new Error("strong encryption is not supported"));
        self.readEntryCursor += 46;
        buffer2 = newBuffer(entry.fileNameLength + entry.extraFieldLength + entry.fileCommentLength);
        readAndAssertNoEof(self.reader, buffer2, 0, buffer2.length, self.readEntryCursor, function(err2) {
          if (err2) return emitErrorAndAutoClose(self, err2);
          if (self.emittedError) return;
          entry.fileNameRaw = buffer2.subarray(0, entry.fileNameLength);
          var fileCommentStart = entry.fileNameLength + entry.extraFieldLength;
          entry.extraFieldRaw = buffer2.subarray(entry.fileNameLength, fileCommentStart);
          entry.fileCommentRaw = buffer2.subarray(fileCommentStart, fileCommentStart + entry.fileCommentLength);
          try {
            entry.extraFields = parseExtraFields(entry.extraFieldRaw);
          } catch (err3) {
            return emitErrorAndAutoClose(self, err3);
          }
          if (self.decodeStrings) {
            var isUtf82 = (entry.generalPurposeBitFlag & 2048) !== 0;
            entry.fileComment = decodeBuffer(entry.fileCommentRaw, isUtf82);
            entry.fileName = getFileNameLowLevel(entry.generalPurposeBitFlag, entry.fileNameRaw, entry.extraFields, self.strictFileNames);
            var errorMessage = validateFileName(entry.fileName);
            if (errorMessage != null) return emitErrorAndAutoClose(self, new Error(errorMessage));
          } else {
            entry.fileComment = entry.fileCommentRaw;
            entry.fileName = entry.fileNameRaw;
          }
          entry.comment = entry.fileComment;
          self.readEntryCursor += buffer2.length;
          self.entriesRead += 1;
          for (var i2 = 0; i2 < entry.extraFields.length; i2++) {
            var extraField = entry.extraFields[i2];
            if (extraField.id !== 1) continue;
            var zip64EiefBuffer = extraField.data;
            var index = 0;
            if (entry.uncompressedSize === 4294967295) {
              if (index + 8 > zip64EiefBuffer.length) {
                return emitErrorAndAutoClose(self, new Error("zip64 extended information extra field does not include uncompressed size"));
              }
              entry.uncompressedSize = readUInt64LE(zip64EiefBuffer, index);
              index += 8;
            }
            if (entry.compressedSize === 4294967295) {
              if (index + 8 > zip64EiefBuffer.length) {
                return emitErrorAndAutoClose(self, new Error("zip64 extended information extra field does not include compressed size"));
              }
              entry.compressedSize = readUInt64LE(zip64EiefBuffer, index);
              index += 8;
            }
            if (entry.relativeOffsetOfLocalHeader === 4294967295) {
              if (index + 8 > zip64EiefBuffer.length) {
                return emitErrorAndAutoClose(self, new Error("zip64 extended information extra field does not include relative header offset"));
              }
              entry.relativeOffsetOfLocalHeader = readUInt64LE(zip64EiefBuffer, index);
              index += 8;
            }
            break;
          }
          if (self.validateEntrySizes && entry.compressionMethod === 0) {
            var expectedCompressedSize = entry.uncompressedSize;
            if (entry.isEncrypted()) {
              expectedCompressedSize += 12;
            }
            if (entry.compressedSize !== expectedCompressedSize) {
              var msg = "compressed/uncompressed size mismatch for stored file: " + entry.compressedSize + " != " + entry.uncompressedSize;
              return emitErrorAndAutoClose(self, new Error(msg));
            }
          }
          self.emit("entry", entry);
          if (!self.lazyEntries) self._readEntry();
        });
      });
    };
    ZipFile.prototype.eachEntry = function() {
      const self = this;
      if (!self.lazyEntries) throw new Error("eachEntry() requires lazyEntries: true");
      if (self.hasEachEntryBeenCalled) throw new Error("eachEntry() must only be called once per ZipFile");
      self.hasEachEntryBeenCalled = true;
      let pendingResolveReject = null;
      self.on("entry", onEntry);
      self.on("end", onEnd);
      self.on("error", onError);
      function cleanup() {
        self.removeListener("entry", onEntry);
        self.removeListener("end", onEnd);
        self.removeListener("error", onError);
        if (self.autoClose) self.close();
      }
      function onEntry(entry) {
        let { resolve: resolve2 } = pendingResolveReject;
        pendingResolveReject = null;
        resolve2({ value: entry });
      }
      function onEnd() {
        let { resolve: resolve2 } = pendingResolveReject;
        pendingResolveReject = null;
        cleanup();
        resolve2({ done: true });
      }
      function onError(err) {
        let { reject } = pendingResolveReject;
        pendingResolveReject = null;
        cleanup();
        reject(err);
      }
      return {
        [Symbol.asyncIterator]() {
          return this;
        },
        next() {
          const promise = new Promise((resolve2, reject) => {
            if (pendingResolveReject != null) throw new Error("next() called before previous Promise was resolved.");
            pendingResolveReject = { resolve: resolve2, reject };
          });
          self.readEntry();
          return promise;
        },
        return(value) {
          cleanup();
          return Promise.resolve({ done: true, value });
        },
        throw(value) {
          cleanup();
          return Promise.reject(value);
        }
      };
    };
    ZipFile.prototype.openReadStream = function(entry, options3, callback) {
      var self = this;
      var relativeStart = 0;
      var relativeEnd = entry.compressedSize;
      if (callback == null) {
        callback = options3;
        options3 = null;
      }
      if (options3 == null) {
        options3 = {};
      } else {
        if (options3.decodeFileData === false) {
          if (options3.decrypt != null) {
            throw new Error("cannot use options.decrypt when options.decodeFileData === false");
          }
          if (options3.decompress != null) {
            throw new Error("cannot use options.decompress when options.decodeFileData === false");
          }
        } else {
          if (options3.decrypt != null) {
            if (!entry.isEncrypted()) {
              throw new Error("options.decrypt can only be specified for encrypted entries. See also option decodeFileData.");
            }
            if (options3.decrypt !== false) throw new Error("invalid options.decrypt value: " + options3.decrypt);
            if (entry.isCompressed()) {
              if (options3.decompress !== false) throw new Error("entry is encrypted and compressed, and options.decompress !== false. See also option decodeFileData.");
            }
          }
          if (options3.decompress != null) {
            if (!entry.isCompressed()) {
              throw new Error("options.decompress can only be specified for compressed entries. See also option decodeFileData.");
            }
            if (!(options3.decompress === false || options3.decompress === true)) {
              throw new Error("invalid options.decompress value: " + options3.decompress);
            }
            decompress = options3.decompress;
          }
        }
        if (options3.start != null) {
          relativeStart = options3.start;
          if (relativeStart < 0) throw new Error("options.start < 0");
          if (relativeStart > entry.compressedSize) throw new Error("options.start > entry.compressedSize");
        }
        if (options3.end != null) {
          relativeEnd = options3.end;
          if (relativeEnd < 0) throw new Error("options.end < 0");
          if (relativeEnd > entry.compressedSize) throw new Error("options.end > entry.compressedSize");
          if (relativeEnd < relativeStart) throw new Error("options.end < options.start");
        }
      }
      var rawMode = options3.decodeFileData === false || // Explicitly requested raw.
      (entry.compressionMethod === 0 || // Naturally without compression.
      entry.compressionMethod === 8 && options3.decompress === false) && (!entry.isEncrypted() || // Naturally without encryption.
      options3.decrypt === false);
      if (options3.start != null || options3.end != null) {
        if (!rawMode) throw new Error("start/end range require options.decodeFileData === false for non-trivial encoded entries.");
      }
      if (!self.isOpen) return callback(new Error("closed"));
      if (entry.isEncrypted() && !rawMode) {
        if (options3.decrypt !== false) return callback(new Error("entry is encrypted, and options.decodeFileData !== false"));
      }
      var decompress;
      if (rawMode) {
        decompress = false;
      } else if (entry.compressionMethod === 8) {
        decompress = options3.decodeFileData !== true;
      } else {
        return callback(new Error("unsupported compression method: " + entry.compressionMethod));
      }
      self.readLocalFileHeader(entry, { minimal: true }, function(err, localFileHeader) {
        if (err) return callback(err);
        self.openReadStreamLowLevel(
          localFileHeader.fileDataStart,
          entry.compressedSize,
          relativeStart,
          relativeEnd,
          decompress,
          entry.uncompressedSize,
          callback
        );
      });
    };
    ZipFile.prototype.openReadStreamLowLevel = function(fileDataStart, compressedSize, relativeStart, relativeEnd, decompress, uncompressedSize, callback) {
      var self = this;
      var fileDataEnd = fileDataStart + compressedSize;
      var readStream = self.reader.createReadStream({
        start: fileDataStart + relativeStart,
        end: fileDataStart + relativeEnd
      });
      var endpointStream = readStream;
      if (decompress) {
        var destroyed = false;
        var inflateFilter = zlib.createInflateRaw();
        readStream.on("error", function(err) {
          setImmediate(function() {
            if (!destroyed) inflateFilter.emit("error", err);
          });
        });
        readStream.pipe(inflateFilter);
        if (self.validateEntrySizes) {
          endpointStream = new AssertByteCountStream(uncompressedSize);
          inflateFilter.on("error", function(err) {
            setImmediate(function() {
              if (!destroyed) endpointStream.emit("error", err);
            });
          });
          inflateFilter.pipe(endpointStream);
        } else {
          endpointStream = inflateFilter;
        }
        installDestroyFn(endpointStream, function() {
          destroyed = true;
          if (inflateFilter !== endpointStream) inflateFilter.unpipe(endpointStream);
          readStream.unpipe(inflateFilter);
          readStream.destroy();
        });
      }
      callback(null, endpointStream);
    };
    ZipFile.prototype.readLocalFileHeader = function(entry, options3, callback) {
      var self = this;
      if (callback == null) {
        callback = options3;
        options3 = null;
      }
      if (options3 == null) options3 = {};
      self.reader.ref();
      var buffer2 = newBuffer(30);
      readAndAssertNoEof(self.reader, buffer2, 0, buffer2.length, entry.relativeOffsetOfLocalHeader, function(err) {
        try {
          if (err) return callback(err);
          var signature = buffer2.readUInt32LE(0);
          if (signature !== 67324752) {
            return callback(new Error("invalid local file header signature: 0x" + signature.toString(16)));
          }
          var fileNameLength = buffer2.readUInt16LE(26);
          var extraFieldLength = buffer2.readUInt16LE(28);
          var fileDataStart = entry.relativeOffsetOfLocalHeader + 30 + fileNameLength + extraFieldLength;
          if (fileDataStart + entry.compressedSize > self.fileSize) {
            return callback(new Error("file data overflows file bounds: " + fileDataStart + " + " + entry.compressedSize + " > " + self.fileSize));
          }
          if (options3.minimal) {
            return callback(null, { fileDataStart });
          }
          var localFileHeader = new LocalFileHeader();
          localFileHeader.fileDataStart = fileDataStart;
          localFileHeader.versionNeededToExtract = buffer2.readUInt16LE(4);
          localFileHeader.generalPurposeBitFlag = buffer2.readUInt16LE(6);
          localFileHeader.compressionMethod = buffer2.readUInt16LE(8);
          localFileHeader.lastModFileTime = buffer2.readUInt16LE(10);
          localFileHeader.lastModFileDate = buffer2.readUInt16LE(12);
          localFileHeader.crc32 = buffer2.readUInt32LE(14);
          localFileHeader.compressedSize = buffer2.readUInt32LE(18);
          localFileHeader.uncompressedSize = buffer2.readUInt32LE(22);
          localFileHeader.fileNameLength = fileNameLength;
          localFileHeader.extraFieldLength = extraFieldLength;
          buffer2 = newBuffer(fileNameLength + extraFieldLength);
          self.reader.ref();
          readAndAssertNoEof(self.reader, buffer2, 0, buffer2.length, entry.relativeOffsetOfLocalHeader + 30, function(err2) {
            try {
              if (err2) return callback(err2);
              localFileHeader.fileName = buffer2.subarray(0, fileNameLength);
              localFileHeader.extraField = buffer2.subarray(fileNameLength);
              return callback(null, localFileHeader);
            } finally {
              self.reader.unref();
            }
          });
        } finally {
          self.reader.unref();
        }
      });
    };
    ZipFile.prototype.openReadStreamPromise = function(entry, options3) {
      return new Promise((resolve2, reject) => {
        this.openReadStream(entry, options3, function(err, readStream) {
          if (err) return reject(err);
          resolve2(readStream);
        });
      });
    };
    ZipFile.prototype.openReadStreamLowLevelPromise = function(fileDataStart, compressedSize, relativeStart, relativeEnd, decompress, uncompressedSize) {
      return new Promise((resolve2, reject) => {
        this.openReadStream(fileDataStart, compressedSize, relativeStart, relativeEnd, decompress, uncompressedSize, function(err, readStream) {
          if (err) return reject(err);
          resolve2(readStream);
        });
      });
    };
    ZipFile.prototype.readLocalFileHeaderPromise = function(entry, options3) {
      return new Promise((resolve2, reject) => {
        this.readLocalFileHeader(entry, options3, function(err, localFileHeader) {
          if (err) return reject(err);
          resolve2(localFileHeader);
        });
      });
    };
    function Entry() {
    }
    Entry.prototype.getLastModDate = function(options3) {
      if (options3 == null) options3 = {};
      if (!options3.forceDosFormat) {
        for (var i2 = 0; i2 < this.extraFields.length; i2++) {
          var extraField = this.extraFields[i2];
          if (extraField.id === 21589) {
            var data2 = extraField.data;
            if (data2.length < 5) continue;
            var flags = data2[0];
            var HAS_MTIME = 1;
            if (!(flags & HAS_MTIME)) continue;
            var posixTimestamp = data2.readInt32LE(1);
            return new Date(posixTimestamp * 1e3);
          } else if (extraField.id === 10) {
            var data2 = extraField.data;
            if (data2.length !== 32) continue;
            if (data2.readUInt16LE(4) !== 1) continue;
            if (data2.readUInt16LE(6) !== 24) continue;
            var hundredNanoSecondsSince1601 = data2.readUInt32LE(8) + 4294967296 * data2.readInt32LE(12);
            var millisecondsSince1970 = hundredNanoSecondsSince1601 / 1e4 - 116444736e5;
            return new Date(millisecondsSince1970);
          }
        }
      }
      return dosDateTimeToDate(this.lastModFileDate, this.lastModFileTime, options3.timezone);
    };
    Entry.prototype.canDecodeFileData = function() {
      return !this.isEncrypted() && (this.compressionMethod === 0 || this.compressionMethod === 8);
    };
    Entry.prototype.isEncrypted = function() {
      return (this.generalPurposeBitFlag & 1) !== 0;
    };
    Entry.prototype.isCompressed = function() {
      return this.compressionMethod === 8;
    };
    function LocalFileHeader() {
    }
    function dosDateTimeToDate(date, time, timezone) {
      var day = date & 31;
      var month = (date >> 5 & 15) - 1;
      var year = (date >> 9 & 127) + 1980;
      var millisecond = 0;
      var second = (time & 31) * 2;
      var minute = time >> 5 & 63;
      var hour = time >> 11 & 31;
      if (timezone == null || timezone === "local") {
        return new Date(year, month, day, hour, minute, second, millisecond);
      } else if (timezone === "UTC") {
        return new Date(Date.UTC(year, month, day, hour, minute, second, millisecond));
      } else {
        throw new Error("unrecognized options.timezone: " + options.timezone);
      }
    }
    function getFileNameLowLevel(generalPurposeBitFlag, fileNameBuffer, extraFields, strictFileNames) {
      var fileName = null;
      for (var i2 = 0; i2 < extraFields.length; i2++) {
        var extraField = extraFields[i2];
        if (extraField.id === 28789) {
          if (extraField.data.length < 6) {
            continue;
          }
          if (extraField.data.readUInt8(0) !== 1) {
            continue;
          }
          var oldNameCrc32 = extraField.data.readUInt32LE(1);
          if (crc322(fileNameBuffer) !== oldNameCrc32) {
            continue;
          }
          fileName = decodeBuffer(extraField.data.subarray(5), true);
          break;
        }
      }
      if (fileName == null) {
        var isUtf82 = (generalPurposeBitFlag & 2048) !== 0;
        fileName = decodeBuffer(fileNameBuffer, isUtf82);
      }
      if (!strictFileNames) {
        fileName = fileName.replace(/\\/g, "/");
      }
      return fileName;
    }
    function validateFileName(fileName) {
      if (fileName.indexOf("\\") !== -1) {
        return "invalid characters in fileName: " + fileName;
      }
      if (/^[a-zA-Z]:/.test(fileName) || /^\//.test(fileName)) {
        return "absolute path: " + fileName;
      }
      if (fileName.split("/").indexOf("..") !== -1) {
        return "invalid relative path: " + fileName;
      }
      return null;
    }
    function parseExtraFields(extraFieldBuffer) {
      var extraFields = [];
      var i2 = 0;
      while (i2 < extraFieldBuffer.length - 3) {
        var headerId = extraFieldBuffer.readUInt16LE(i2 + 0);
        var dataSize = extraFieldBuffer.readUInt16LE(i2 + 2);
        var dataStart = i2 + 4;
        var dataEnd = dataStart + dataSize;
        if (dataEnd > extraFieldBuffer.length) throw new Error("extra field length exceeds extra field buffer size");
        var dataBuffer = extraFieldBuffer.subarray(dataStart, dataEnd);
        extraFields.push({
          id: headerId,
          data: dataBuffer
        });
        i2 = dataEnd;
      }
      return extraFields;
    }
    function readAndAssertNoEof(reader, buffer2, offset2, length, position, callback) {
      if (length === 0) {
        return setImmediate(function() {
          callback(null, newBuffer(0));
        });
      }
      reader.read(buffer2, offset2, length, position, function(err, bytesRead) {
        if (err) return callback(err);
        if (bytesRead < length) {
          return callback(new Error("unexpected EOF"));
        }
        callback();
      });
    }
    util.inherits(AssertByteCountStream, Transform);
    function AssertByteCountStream(byteCount) {
      Transform.call(this);
      this.actualByteCount = 0;
      this.expectedByteCount = byteCount;
    }
    AssertByteCountStream.prototype._transform = function(chunk, encoding, cb) {
      this.actualByteCount += chunk.length;
      if (this.actualByteCount > this.expectedByteCount) {
        var msg = "too many bytes in the stream. expected " + this.expectedByteCount + ". got at least " + this.actualByteCount;
        return cb(new Error(msg));
      }
      cb(null, chunk);
    };
    AssertByteCountStream.prototype._flush = function(cb) {
      if (this.actualByteCount < this.expectedByteCount) {
        var msg = "not enough bytes in the stream. expected " + this.expectedByteCount + ". got only " + this.actualByteCount;
        return cb(new Error(msg));
      }
      cb();
    };
    util.inherits(RandomAccessReader, EventEmitter);
    function RandomAccessReader() {
      EventEmitter.call(this);
      this.refCount = 0;
    }
    RandomAccessReader.prototype.ref = function() {
      this.refCount += 1;
    };
    RandomAccessReader.prototype.unref = function() {
      var self = this;
      self.refCount -= 1;
      if (self.refCount > 0) return;
      if (self.refCount < 0) throw new Error("invalid unref");
      self.close(onCloseDone);
      function onCloseDone(err) {
        if (err) return self.emit("error", err);
        self.emit("close");
      }
    };
    RandomAccessReader.prototype.createReadStream = function(options3) {
      if (options3 == null) options3 = {};
      var start = options3.start;
      var end = options3.end;
      if (start === end) {
        var emptyStream = new PassThrough();
        setImmediate(function() {
          emptyStream.end();
        });
        return emptyStream;
      }
      var stream = this._readStreamForRange(start, end);
      var destroyed = false;
      var refUnrefFilter = new RefUnrefFilter(this);
      stream.on("error", function(err) {
        setImmediate(function() {
          if (!destroyed) refUnrefFilter.emit("error", err);
        });
      });
      installDestroyFn(refUnrefFilter, function() {
        stream.unpipe(refUnrefFilter);
        refUnrefFilter.unref();
        stream.destroy();
      });
      var byteCounter = new AssertByteCountStream(end - start);
      refUnrefFilter.on("error", function(err) {
        setImmediate(function() {
          if (!destroyed) byteCounter.emit("error", err);
        });
      });
      installDestroyFn(byteCounter, function() {
        destroyed = true;
        refUnrefFilter.unpipe(byteCounter);
        refUnrefFilter.destroy();
      });
      return stream.pipe(refUnrefFilter).pipe(byteCounter);
    };
    RandomAccessReader.prototype._readStreamForRange = function(start, end) {
      throw new Error("not implemented");
    };
    RandomAccessReader.prototype.read = function(buffer2, offset2, length, position, callback) {
      var readStream = this.createReadStream({ start: position, end: position + length });
      var writeStream = new Writable();
      var written = 0;
      writeStream._write = function(chunk, encoding, cb) {
        chunk.copy(buffer2, offset2 + written, 0, chunk.length);
        written += chunk.length;
        cb();
      };
      writeStream.on("finish", callback);
      readStream.on("error", function(error) {
        callback(error);
      });
      readStream.pipe(writeStream);
    };
    RandomAccessReader.prototype.close = function(callback) {
      setImmediate(callback);
    };
    util.inherits(RefUnrefFilter, PassThrough);
    function RefUnrefFilter(context) {
      PassThrough.call(this);
      this.context = context;
      this.context.ref();
      this.unreffedYet = false;
    }
    RefUnrefFilter.prototype._flush = function(cb) {
      this.unref();
      cb();
    };
    RefUnrefFilter.prototype.unref = function(cb) {
      if (this.unreffedYet) return;
      this.unreffedYet = true;
      this.context.unref();
    };
    var cp437 = "\0\u263A\u263B\u2665\u2666\u2663\u2660\u2022\u25D8\u25CB\u25D9\u2642\u2640\u266A\u266B\u263C\u25BA\u25C4\u2195\u203C\xB6\xA7\u25AC\u21A8\u2191\u2193\u2192\u2190\u221F\u2194\u25B2\u25BC !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\u2302\xC7\xFC\xE9\xE2\xE4\xE0\xE5\xE7\xEA\xEB\xE8\xEF\xEE\xEC\xC4\xC5\xC9\xE6\xC6\xF4\xF6\xF2\xFB\xF9\xFF\xD6\xDC\xA2\xA3\xA5\u20A7\u0192\xE1\xED\xF3\xFA\xF1\xD1\xAA\xBA\xBF\u2310\xAC\xBD\xBC\xA1\xAB\xBB\u2591\u2592\u2593\u2502\u2524\u2561\u2562\u2556\u2555\u2563\u2551\u2557\u255D\u255C\u255B\u2510\u2514\u2534\u252C\u251C\u2500\u253C\u255E\u255F\u255A\u2554\u2569\u2566\u2560\u2550\u256C\u2567\u2568\u2564\u2565\u2559\u2558\u2552\u2553\u256B\u256A\u2518\u250C\u2588\u2584\u258C\u2590\u2580\u03B1\xDF\u0393\u03C0\u03A3\u03C3\xB5\u03C4\u03A6\u0398\u03A9\u03B4\u221E\u03C6\u03B5\u2229\u2261\xB1\u2265\u2264\u2320\u2321\xF7\u2248\xB0\u2219\xB7\u221A\u207F\xB2\u25A0\xA0";
    function decodeBuffer(buffer2, isUtf82) {
      if (isUtf82) {
        return buffer2.toString("utf8");
      } else {
        var result = "";
        for (var i2 = 0; i2 < buffer2.length; i2++) {
          result += cp437[buffer2[i2]];
        }
        return result;
      }
    }
    function readUInt64LE(buffer2, offset2) {
      var lower32 = buffer2.readUInt32LE(offset2);
      var upper32 = buffer2.readUInt32LE(offset2 + 4);
      return upper32 * 4294967296 + lower32;
    }
    var newBuffer;
    if (typeof Buffer.allocUnsafe === "function") {
      newBuffer = function(len) {
        return Buffer.allocUnsafe(len);
      };
    } else {
      newBuffer = function(len) {
        return new Buffer(len);
      };
    }
    function installDestroyFn(stream, fn) {
      if (typeof stream.destroy === "function") {
        stream._destroy = function(err, cb) {
          fn();
          if (cb != null) cb(err);
        };
      } else {
        stream.destroy = fn;
      }
    }
    function defaultCallback(err) {
      if (err) throw err;
    }
  }
});

// knolo/node_modules/@knolo/core/dist/utils/utf8.js
function getTextDecoder() {
  try {
    const td = new TextDecoder();
    return td;
  } catch {
    return {
      decode: (u8) => {
        let out = "";
        for (let i2 = 0; i2 < u8.length; ) {
          const a = u8[i2++];
          if (a < 128) {
            out += String.fromCharCode(a);
          } else if ((a & 224) === 192) {
            const b2 = u8[i2++] & 63;
            const cp = (a & 31) << 6 | b2;
            out += String.fromCharCode(cp);
          } else if ((a & 240) === 224) {
            const b2 = u8[i2++] & 63;
            const c2 = u8[i2++] & 63;
            const cp = (a & 15) << 12 | b2 << 6 | c2;
            out += String.fromCharCode(cp);
          } else {
            const b2 = u8[i2++] & 63;
            const c2 = u8[i2++] & 63;
            const d2 = u8[i2++] & 63;
            let cp = (a & 7) << 18 | b2 << 12 | c2 << 6 | d2;
            cp -= 65536;
            out += String.fromCharCode(55296 + (cp >> 10), 56320 + (cp & 1023));
          }
        }
        return out;
      }
    };
  }
}
function getTextEncoder() {
  try {
    const te2 = new TextEncoder();
    return te2;
  } catch {
    return {
      encode: (s2) => {
        const out = [];
        for (let i2 = 0; i2 < s2.length; i2++) {
          let cp = s2.charCodeAt(i2);
          if (cp >= 55296 && cp <= 56319 && i2 + 1 < s2.length) {
            const next = s2.charCodeAt(++i2);
            cp = 65536 + (cp - 55296 << 10) + (next - 56320);
          }
          if (cp < 128)
            out.push(cp);
          else if (cp < 2048)
            out.push(192 | cp >> 6, 128 | cp & 63);
          else if (cp < 65536)
            out.push(224 | cp >> 12, 128 | cp >> 6 & 63, 128 | cp & 63);
          else
            out.push(240 | cp >> 18, 128 | cp >> 12 & 63, 128 | cp >> 6 & 63, 128 | cp & 63);
        }
        return new Uint8Array(out);
      }
    };
  }
}
var init_utf8 = __esm({
  "knolo/node_modules/@knolo/core/dist/utils/utf8.js"() {
  }
});

// knolo/node_modules/@knolo/core/dist/utils/sha256.js
function sha256Hex(input) {
  const bitLength = input.length * 8;
  const paddedLength = input.length + 9 + 63 >> 6 << 6;
  const data2 = new Uint8Array(paddedLength);
  data2.set(input);
  data2[input.length] = 128;
  const dv = new DataView(data2.buffer);
  dv.setUint32(paddedLength - 4, bitLength >>> 0, false);
  dv.setUint32(paddedLength - 8, Math.floor(bitLength / 4294967296) >>> 0, false);
  let h0 = 1779033703, h1 = 3144134277, h2 = 1013904242, h3 = 2773480762;
  let h4 = 1359893119, h5 = 2600822924, h6 = 528734635, h7 = 1541459225;
  const w2 = new Uint32Array(64);
  for (let off = 0; off < data2.length; off += 64) {
    for (let i2 = 0; i2 < 16; i2++)
      w2[i2] = dv.getUint32(off + i2 * 4, false);
    for (let i2 = 16; i2 < 64; i2++) {
      const s0 = rotr(w2[i2 - 15], 7) ^ rotr(w2[i2 - 15], 18) ^ w2[i2 - 15] >>> 3;
      const s1 = rotr(w2[i2 - 2], 17) ^ rotr(w2[i2 - 2], 19) ^ w2[i2 - 2] >>> 10;
      w2[i2] = w2[i2 - 16] + s0 + w2[i2 - 7] + s1 >>> 0;
    }
    let a = h0, b2 = h1, c2 = h2, d2 = h3, e2 = h4, f2 = h5, g2 = h6, hh = h7;
    for (let i2 = 0; i2 < 64; i2++) {
      const S1 = rotr(e2, 6) ^ rotr(e2, 11) ^ rotr(e2, 25);
      const ch = e2 & f2 ^ ~e2 & g2;
      const t1 = hh + S1 + ch + K[i2] + w2[i2] >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = a & b2 ^ a & c2 ^ b2 & c2;
      const t2 = S0 + maj >>> 0;
      hh = g2;
      g2 = f2;
      f2 = e2;
      e2 = d2 + t1 >>> 0;
      d2 = c2;
      c2 = b2;
      b2 = a;
      a = t1 + t2 >>> 0;
    }
    h0 = h0 + a >>> 0;
    h1 = h1 + b2 >>> 0;
    h2 = h2 + c2 >>> 0;
    h3 = h3 + d2 >>> 0;
    h4 = h4 + e2 >>> 0;
    h5 = h5 + f2 >>> 0;
    h6 = h6 + g2 >>> 0;
    h7 = h7 + hh >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((x2) => x2.toString(16).padStart(8, "0")).join("");
}
var K, rotr;
var init_sha256 = __esm({
  "knolo/node_modules/@knolo/core/dist/utils/sha256.js"() {
    K = new Uint32Array([
      1116352408,
      1899447441,
      3049323471,
      3921009573,
      961987163,
      1508970993,
      2453635748,
      2870763221,
      3624381080,
      310598401,
      607225278,
      1426881987,
      1925078388,
      2162078206,
      2614888103,
      3248222580,
      3835390401,
      4022224774,
      264347078,
      604807628,
      770255983,
      1249150122,
      1555081692,
      1996064986,
      2554220882,
      2821834349,
      2952996808,
      3210313671,
      3336571891,
      3584528711,
      113926993,
      338241895,
      666307205,
      773529912,
      1294757372,
      1396182291,
      1695183700,
      1986661051,
      2177026350,
      2456956037,
      2730485921,
      2820302411,
      3259730800,
      3345764771,
      3516065817,
      3600352804,
      4094571909,
      275423344,
      430227734,
      506948616,
      659060556,
      883997877,
      958139571,
      1322822218,
      1537002063,
      1747873779,
      1955562222,
      2024104815,
      2227730452,
      2361852424,
      2428436474,
      2756734187,
      3204031479,
      3329325298
    ]);
    rotr = (x2, n2) => x2 >>> n2 | x2 << 32 - n2;
  }
});

// knolo/node_modules/@knolo/core/dist/cbor.js
function canonicalCbor(value) {
  const out = [];
  encodeCbor(value, out);
  return Uint8Array.from(out);
}
function digestDomain(domain, payload) {
  return `${SHA256_PREFIX}${sha256Hex(concat(getTextEncoder().encode(`knolo:${domain}:v1\0`), payload))}`;
}
function digestBytes(digest3) {
  if (!digest3.startsWith(SHA256_PREFIX) || digest3.length !== SHA256_PREFIX.length + 64) {
    throw new Error(`Invalid digest: ${digest3}`);
  }
  const hex = digest3.slice(SHA256_PREFIX.length);
  const out = new Uint8Array(32);
  for (let i2 = 0; i2 < out.length; i2++) {
    const byte = Number.parseInt(hex.slice(i2 * 2, i2 * 2 + 2), 16);
    if (!Number.isInteger(byte))
      throw new Error(`Invalid digest: ${digest3}`);
    out[i2] = byte;
  }
  return out;
}
function encodeCbor(value, out) {
  if (value === null) {
    out.push(246);
    return;
  }
  if (typeof value === "boolean") {
    out.push(value ? 245 : 244);
    return;
  }
  if (typeof value === "string") {
    const bytes = getTextEncoder().encode(value);
    encodeLength(3, bytes.length, out);
    appendBytes(out, bytes);
    return;
  }
  if (value instanceof Uint8Array) {
    encodeLength(2, value.length, out);
    appendBytes(out, value);
    return;
  }
  if (typeof value === "number" || typeof value === "bigint") {
    if (typeof value === "number" && !Number.isSafeInteger(value))
      throw new Error("V5 CBOR numbers must be safe integers.");
    const n2 = typeof value === "number" ? BigInt(value) : value;
    if (n2 >= 0n)
      encodeLength(0, n2, out);
    else
      encodeLength(1, -1n - n2, out);
    return;
  }
  if (Array.isArray(value)) {
    encodeLength(4, value.length, out);
    for (const item of value)
      encodeCbor(item, out);
    return;
  }
  const entries = Object.entries(value).sort(([a], [b2]) => compareUtf8(a, b2));
  encodeLength(5, entries.length, out);
  for (const [key4, item] of entries) {
    encodeCbor(key4, out);
    encodeCbor(item, out);
  }
}
function appendBytes(out, bytes) {
  for (let i2 = 0; i2 < bytes.length; i2++)
    out.push(bytes[i2]);
}
function encodeLength(major, length, out) {
  const n2 = BigInt(length);
  if (n2 < 24n) {
    out.push(major << 5 | Number(n2));
  } else if (n2 <= 0xffn) {
    out.push(major << 5 | 24, Number(n2));
  } else if (n2 <= 0xffffn) {
    out.push(major << 5 | 25, Number(n2 >> 8n), Number(n2 & 0xffn));
  } else if (n2 <= 0xffffffffn) {
    out.push(major << 5 | 26, Number(n2 >> 24n & 0xffn), Number(n2 >> 16n & 0xffn), Number(n2 >> 8n & 0xffn), Number(n2 & 0xffn));
  } else {
    out.push(major << 5 | 27);
    for (let shift = 56n; shift >= 0n; shift -= 8n)
      out.push(Number(n2 >> shift & 0xffn));
  }
}
function compareUtf8(a, b2) {
  const aa = getTextEncoder().encode(a), bb = getTextEncoder().encode(b2);
  for (let i2 = 0; i2 < Math.min(aa.length, bb.length); i2++)
    if (aa[i2] !== bb[i2])
      return aa[i2] - bb[i2];
  return aa.length - bb.length;
}
function decodeCanonicalCbor(bytes) {
  const reader = new CborReader(bytes);
  const value = reader.read();
  if (!reader.done)
    throw new Error("Trailing bytes in V5 CBOR payload.");
  if (!bytesEqual(canonicalCbor(value), bytes))
    throw new Error("Non-canonical V5 CBOR payload.");
  return value;
}
function decodeCbor(bytes) {
  return decodeCanonicalCbor(bytes);
}
function bytesToDigest(bytes) {
  return `${SHA256_PREFIX}${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
function concat(a, b2) {
  const out = new Uint8Array(a.length + b2.length);
  out.set(a);
  out.set(b2, a.length);
  return out;
}
function bytesEqual(a, b2) {
  return a.length === b2.length && a.every((byte, index) => byte === b2[index]);
}
var SHA256_PREFIX, CborReader;
var init_cbor = __esm({
  "knolo/node_modules/@knolo/core/dist/cbor.js"() {
    init_sha256();
    init_utf8();
    SHA256_PREFIX = "sha256-";
    CborReader = class {
      constructor(bytes) {
        this.bytes = bytes;
        this.offset = 0;
      }
      get done() {
        return this.offset === this.bytes.length;
      }
      read() {
        const initial = this.readByte();
        const major = initial >> 5;
        const ai = initial & 31;
        if (major === 0)
          return this.readLength(ai);
        if (major === 1)
          return -1n - this.readLength(ai);
        if (major === 2)
          return this.readBytes(this.readLength(ai));
        if (major === 3)
          return getTextDecoder().decode(this.readBytes(this.readLength(ai)));
        if (major === 4) {
          const length = this.readCollectionLength(ai, 1);
          const out = [];
          for (let i2 = 0; i2 < length; i2++)
            out.push(this.read());
          return out;
        }
        if (major === 5) {
          const length = this.readCollectionLength(ai, 2);
          const out = {};
          for (let i2 = 0; i2 < length; i2++) {
            const key4 = this.read();
            if (typeof key4 !== "string")
              throw new Error("V5 CBOR map key must be text.");
            if (Object.prototype.hasOwnProperty.call(out, key4))
              throw new Error("Duplicate V5 CBOR map key.");
            Object.defineProperty(out, key4, {
              value: this.read(),
              enumerable: true,
              writable: true,
              configurable: true
            });
          }
          return out;
        }
        if (major === 7 && ai === 20)
          return false;
        if (major === 7 && ai === 21)
          return true;
        if (major === 7 && ai === 22)
          return null;
        throw new Error("Unsupported V5 CBOR value.");
      }
      readCollectionLength(ai, minimumBytesPerEntry) {
        const length = this.readLength(ai);
        if (length > BigInt(Math.floor((this.bytes.length - this.offset) / minimumBytesPerEntry)))
          throw new Error("Truncated V5 CBOR collection.");
        return Number(length);
      }
      readByte() {
        if (this.offset >= this.bytes.length)
          throw new Error("Truncated V5 CBOR value.");
        return this.bytes[this.offset++];
      }
      readLength(ai) {
        if (ai < 24)
          return BigInt(ai);
        if (ai === 24)
          return BigInt(this.readByte());
        if (ai === 25)
          return BigInt(this.readByte() * 256 + this.readByte());
        if (ai === 26)
          return BigInt(this.readByte() * 16777216 + this.readByte() * 65536 + this.readByte() * 256 + this.readByte());
        if (ai === 27) {
          let value = 0n;
          for (let i2 = 0; i2 < 8; i2++)
            value = value << 8n | BigInt(this.readByte());
          return value;
        }
        throw new Error("Indefinite-length V5 CBOR is not allowed.");
      }
      readBytes(length) {
        if (length > BigInt(this.bytes.length - this.offset))
          throw new Error("Truncated V5 CBOR byte string.");
        const n2 = Number(length);
        const out = this.bytes.slice(this.offset, this.offset + n2);
        this.offset += n2;
        return out;
      }
    };
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/varint.js
function asU64(value) {
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError("VQF integer must be an unsigned safe integer.");
    }
    value = BigInt(value);
  }
  if (typeof value !== "bigint" || value < 0n || value > MAX_U64) {
    throw new RangeError("VQF integer exceeds the unsigned 64-bit range.");
  }
  return value;
}
function writeUVarint(value, output) {
  let remaining = asU64(value);
  do {
    const byte = Number(remaining & 0x7fn);
    remaining >>= 7n;
    output.push(remaining === 0n ? byte : byte | 128);
  } while (remaining !== 0n);
}
function readUVarint(bytes, offset2) {
  if (!Number.isSafeInteger(offset2) || offset2 < 0 || offset2 > bytes.length) {
    throw new RangeError("Invalid VQF varint offset.");
  }
  let value = 0n;
  for (let i2 = 0; i2 < 10; i2++) {
    if (offset2 + i2 >= bytes.length)
      throw new Error("Truncated VQF varint.");
    const byte = bytes[offset2 + i2];
    if (i2 === 9 && byte > 1) {
      throw new RangeError("VQF varint exceeds the unsigned 64-bit range.");
    }
    value |= BigInt(byte & 127) << BigInt(7 * i2);
    if ((byte & 128) === 0) {
      if (i2 > 0 && byte === 0)
        throw new Error("Non-canonical VQF varint.");
      return { value, nextOffset: offset2 + i2 + 1 };
    }
  }
  throw new RangeError("VQF varint exceeds the unsigned 64-bit range.");
}
function u64ToNumber(value, maximum = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(maximum) || maximum < 0) {
    throw new RangeError("Invalid VQF numeric bound.");
  }
  if (value < 0n || value > BigInt(maximum)) {
    throw new RangeError("VQF integer exceeds the numeric bound.");
  }
  return Number(value);
}
var MAX_U64;
var init_varint = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/varint.js"() {
    MAX_U64 = (1n << 64n) - 1n;
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/byte_reader.js
function checkBufferLimit(maxBytes) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0 || maxBytes > MAX_VQF_BUFFER_BYTES) {
    throw new RangeError("Invalid VQF byte buffer limit.");
  }
}
var MAX_VQF_BUFFER_BYTES, VqfByteReader;
var init_byte_reader = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/byte_reader.js"() {
    init_varint();
    MAX_VQF_BUFFER_BYTES = 512 * 1024 * 1024;
    VqfByteReader = class {
      constructor(bytes, maxBytes = MAX_VQF_BUFFER_BYTES) {
        this.bytes = bytes;
        this.cursor = 0;
        checkBufferLimit(maxBytes);
        if (bytes.length > maxBytes) {
          throw new RangeError("VQF input exceeds the byte buffer limit.");
        }
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      }
      get offset() {
        return this.cursor;
      }
      get remaining() {
        return this.bytes.length - this.cursor;
      }
      require(length) {
        if (!Number.isSafeInteger(length) || length < 0 || length > this.remaining) {
          throw new RangeError("Invalid or truncated VQF byte range.");
        }
      }
      readByte() {
        this.require(1);
        return this.bytes[this.cursor++];
      }
      readBytes(length) {
        this.require(length);
        const result = Uint8Array.from(this.bytes.subarray(this.cursor, this.cursor + length));
        this.cursor += length;
        return result;
      }
      readUint16LE() {
        this.require(2);
        const value = this.view.getUint16(this.cursor, true);
        this.cursor += 2;
        return value;
      }
      readUint32LE() {
        this.require(4);
        const value = this.view.getUint32(this.cursor, true);
        this.cursor += 4;
        return value;
      }
      readUint64LE() {
        this.require(8);
        const value = this.view.getBigUint64(this.cursor, true);
        this.cursor += 8;
        return value;
      }
      readUVarint() {
        const result = readUVarint(this.bytes, this.cursor);
        this.cursor = result.nextOffset;
        return result.value;
      }
      readUVarintNumber(maximum = Number.MAX_SAFE_INTEGER) {
        const result = readUVarint(this.bytes, this.cursor);
        const value = u64ToNumber(result.value, maximum);
        this.cursor = result.nextOffset;
        return value;
      }
      assertFinished() {
        if (this.remaining !== 0)
          throw new Error("Trailing VQF bytes.");
      }
    };
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/byte_writer.js
var VqfByteWriter;
var init_byte_writer = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/byte_writer.js"() {
    init_varint();
    init_byte_reader();
    VqfByteWriter = class {
      constructor(maxBytes = MAX_VQF_BUFFER_BYTES) {
        this.maxBytes = maxBytes;
        this.cursor = 0;
        checkBufferLimit(maxBytes);
        this.bytes = new Uint8Array(Math.min(64, maxBytes));
      }
      get length() {
        return this.cursor;
      }
      reserve(length) {
        if (length > this.maxBytes - this.cursor) {
          throw new RangeError("VQF output exceeds the byte buffer limit.");
        }
        const required = this.cursor + length;
        if (required <= this.bytes.length)
          return;
        const next = new Uint8Array(Math.min(this.maxBytes, Math.max(required, this.bytes.length * 2)));
        next.set(this.bytes);
        this.bytes = next;
      }
      checkInteger(value, maximum) {
        if (!Number.isSafeInteger(value) || value < 0 || value > maximum) {
          throw new RangeError("Invalid VQF fixed-width unsigned integer.");
        }
      }
      writeByte(value) {
        this.checkInteger(value, 255);
        this.reserve(1);
        this.bytes[this.cursor++] = value;
      }
      writeBytes(bytes) {
        this.reserve(bytes.length);
        this.bytes.set(bytes, this.cursor);
        this.cursor += bytes.length;
      }
      writeUint16LE(value) {
        this.checkInteger(value, 65535);
        this.reserve(2);
        new DataView(this.bytes.buffer).setUint16(this.cursor, value, true);
        this.cursor += 2;
      }
      writeUint32LE(value) {
        this.checkInteger(value, 4294967295);
        this.reserve(4);
        new DataView(this.bytes.buffer).setUint32(this.cursor, value, true);
        this.cursor += 4;
      }
      writeUint64LE(value) {
        const integer2 = asU64(value);
        this.reserve(8);
        new DataView(this.bytes.buffer).setBigUint64(this.cursor, integer2, true);
        this.cursor += 8;
      }
      writeUVarint(value) {
        const bytes = [];
        writeUVarint(value, bytes);
        this.reserve(bytes.length);
        this.bytes.set(bytes, this.cursor);
        this.cursor += bytes.length;
      }
      /** Returns an independent snapshot; subsequent writes cannot change it. */
      finish() {
        return this.bytes.slice(0, this.cursor);
      }
    };
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/table_utils.js
function tableLimits(options3 = {}) {
  const maxEntries = options3.maxEntries ?? 1e6;
  const maxBytes = options3.maxBytes ?? 64 * 1024 * 1024;
  checkBufferLimit(maxBytes);
  if (!Number.isSafeInteger(maxEntries) || maxEntries < 0 || maxEntries > 1e6) {
    throw new RangeError("Invalid VQF table entry limit.");
  }
  return { maxEntries, maxBytes };
}
function compareBytes(a, b2) {
  for (let i2 = 0; i2 < Math.min(a.length, b2.length); i2++) {
    if (a[i2] !== b2[i2])
      return a[i2] - b2[i2];
  }
  return a.length - b2.length;
}
function varintSize(value) {
  let size = 1;
  while (value >= 128) {
    value = Math.floor(value / 128);
    size++;
  }
  return size;
}
function checkOrdinal(ordinal, count) {
  if (!Number.isSafeInteger(ordinal) || ordinal < 0 || ordinal >= count) {
    throw new RangeError("Invalid VQF table ordinal.");
  }
}
function encodeString(value, maxBytes) {
  if (typeof value !== "string")
    throw new Error("Expected VQF string.");
  let length = 0;
  for (let i2 = 0; i2 < value.length; i2++) {
    const cp = value.charCodeAt(i2);
    if (cp >= 55296 && cp <= 56319) {
      const next = value.charCodeAt(++i2);
      if (!(next >= 56320 && next <= 57343))
        throw new Error("Invalid VQF Unicode scalar.");
      length += 4;
    } else if (cp >= 56320 && cp <= 57343) {
      throw new Error("Invalid VQF Unicode scalar.");
    } else
      length += cp < 128 ? 1 : cp < 2048 ? 2 : 3;
    if (length > maxBytes)
      throw new RangeError("VQF strings exceed the byte limit.");
  }
  return getTextEncoder().encode(value);
}
function decodeString(bytes) {
  const prefixed = new Uint8Array(bytes.length + 1);
  prefixed[0] = 97;
  prefixed.set(bytes, 1);
  const value = getTextDecoder().decode(prefixed).slice(1);
  if (compareBytes(encodeString(value, bytes.length), bytes) !== 0) {
    throw new Error("Invalid VQF UTF-8 encoding.");
  }
  return value;
}
var init_table_utils = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/table_utils.js"() {
    init_byte_reader();
    init_utf8();
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/digest_table.js
function digestBytes2(digest3) {
  if (typeof digest3 !== "string" || digest3.length !== 71 || !/^sha256-[0-9a-f]{64}$/.test(digest3)) {
    throw new Error("Invalid canonical VQF SHA-256 digest.");
  }
  return Uint8Array.from({ length: 32 }, (_2, i2) => Number.parseInt(digest3.slice(7 + i2 * 2, 9 + i2 * 2), 16));
}
var VqfDigestTable;
var init_digest_table = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/digest_table.js"() {
    init_byte_reader();
    init_byte_writer();
    init_table_utils();
    VqfDigestTable = class _VqfDigestTable {
      constructor(raw) {
        this.raw = raw;
      }
      get count() {
        return this.raw.length / 32;
      }
      get digests() {
        return this.raw.slice();
      }
      static build(digests, options3 = {}) {
        const limits = tableLimits(options3);
        const unique = /* @__PURE__ */ new Map();
        let count = 0;
        for (const digest3 of digests) {
          if (++count > limits.maxEntries)
            throw new RangeError("VQF digest input exceeds the entry limit.");
          const bytes = digestBytes2(digest3);
          if (!unique.has(digest3)) {
            const next = unique.size + 1;
            if (varintSize(next) + next * 32 > limits.maxBytes)
              throw new RangeError("VQF digest table exceeds the byte limit.");
            unique.set(digest3, bytes);
          }
        }
        const values = [...unique.values()].sort(compareBytes);
        if (varintSize(values.length) + values.length * 32 > limits.maxBytes)
          throw new RangeError("VQF digest table exceeds the byte limit.");
        const raw = new Uint8Array(values.length * 32);
        values.forEach((value, i2) => raw.set(value, i2 * 32));
        return new _VqfDigestTable(raw);
      }
      static decode(bytes, options3 = {}) {
        const limits = tableLimits(options3);
        const reader = new VqfByteReader(bytes, limits.maxBytes);
        const count = reader.readUVarintNumber(limits.maxEntries);
        if (count * 32 !== reader.remaining)
          throw new Error("Invalid VQF digest table length.");
        const raw = reader.readBytes(count * 32);
        for (let i2 = 1; i2 < count; i2++) {
          if (compareBytes(raw.subarray((i2 - 1) * 32, i2 * 32), raw.subarray(i2 * 32, (i2 + 1) * 32)) >= 0) {
            throw new Error("VQF digest table is not strictly sorted.");
          }
        }
        reader.assertFinished();
        return new _VqfDigestTable(raw);
      }
      encode() {
        const writer = new VqfByteWriter(varintSize(this.count) + this.raw.length);
        writer.writeUVarint(this.count);
        writer.writeBytes(this.raw);
        return writer.finish();
      }
      digestAt(ordinal) {
        checkOrdinal(ordinal, this.count);
        return `sha256-${Array.from(this.raw.subarray(ordinal * 32, (ordinal + 1) * 32), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
      }
      ordinalOf(digest3) {
        const bytes = digestBytes2(digest3);
        let low = 0, high = this.count;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          const order = compareBytes(this.raw.subarray(mid * 32, (mid + 1) * 32), bytes);
          if (order === 0)
            return mid;
          if (order < 0)
            low = mid + 1;
          else
            high = mid;
        }
        throw new Error("Digest is absent from VQF table.");
      }
    };
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/string_table.js
var VqfStringTable;
var init_string_table = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/string_table.js"() {
    init_byte_reader();
    init_byte_writer();
    init_table_utils();
    VqfStringTable = class _VqfStringTable {
      constructor(values, encoded, maxBytes) {
        this.values = values;
        this.encoded = encoded;
        this.maxBytes = maxBytes;
        this.ordinals = new Map(values.map((value, i2) => [value, i2]));
      }
      get count() {
        return this.values.length;
      }
      get strings() {
        return [...this.values];
      }
      static build(input, options3 = {}) {
        const limits = tableLimits(options3);
        const candidates2 = /* @__PURE__ */ new Map();
        let count = 0, total = 0;
        for (const value of input) {
          if (++count > limits.maxEntries)
            throw new RangeError("VQF string input exceeds the entry limit.");
          const bytes = encodeString(value, limits.maxBytes - total);
          total += bytes.length;
          const existing = candidates2.get(value);
          if (existing)
            existing.count++;
          else
            candidates2.set(value, { value, bytes, count: 1 });
        }
        const values = [], encoded = [];
        let tableBytes = 1;
        for (const entry of [...candidates2.values()].sort((a, b2) => compareBytes(a.bytes, b2.bytes))) {
          const payloadCost = varintSize(entry.bytes.length) + entry.bytes.length;
          const countGrowth = varintSize(values.length + 1) - varintSize(values.length);
          const gain = entry.count * (1 + payloadCost - (1 + varintSize(values.length))) - payloadCost - countGrowth;
          if (gain <= 0)
            continue;
          tableBytes += payloadCost + countGrowth;
          if (tableBytes > limits.maxBytes)
            throw new RangeError("VQF string table exceeds the byte limit.");
          values.push(entry.value);
          encoded.push(entry.bytes);
        }
        if (tableBytes > limits.maxBytes)
          throw new RangeError("VQF string table exceeds the byte limit.");
        return new _VqfStringTable(values, encoded, limits.maxBytes);
      }
      static decode(bytes, options3 = {}) {
        const limits = tableLimits(options3);
        const reader = new VqfByteReader(bytes, limits.maxBytes);
        const count = reader.readUVarintNumber(limits.maxEntries);
        if (count > reader.remaining)
          throw new Error("Truncated VQF string table.");
        const values = [], encoded = [];
        for (let i2 = 0; i2 < count; i2++) {
          const length = reader.readUVarintNumber(reader.remaining);
          const raw = reader.readBytes(length);
          if (i2 > 0 && compareBytes(encoded[i2 - 1], raw) >= 0)
            throw new Error("VQF string table is not strictly sorted.");
          values.push(decodeString(raw));
          encoded.push(raw);
        }
        reader.assertFinished();
        return new _VqfStringTable(values, encoded, limits.maxBytes);
      }
      encode() {
        const writer = new VqfByteWriter(this.maxBytes);
        writer.writeUVarint(this.count);
        for (const bytes of this.encoded) {
          writer.writeUVarint(bytes.length);
          writer.writeBytes(bytes);
        }
        return writer.finish();
      }
      stringAt(ordinal) {
        checkOrdinal(ordinal, this.count);
        return this.values[ordinal];
      }
      ordinalOf(value) {
        return this.ordinals.get(value);
      }
      encodeValue(value) {
        const writer = new VqfByteWriter(this.maxBytes);
        this.writeValue(value, writer);
        return writer.finish();
      }
      writeValue(value, writer) {
        const ordinal = this.ordinalOf(value);
        const bytes = encodeString(value, this.maxBytes);
        if (ordinal !== void 0 && 1 + varintSize(ordinal) < 1 + varintSize(bytes.length) + bytes.length) {
          writer.writeByte(1);
          writer.writeUVarint(ordinal);
        } else {
          writer.writeByte(0);
          writer.writeUVarint(bytes.length);
          writer.writeBytes(bytes);
        }
      }
      decodeValue(bytes) {
        const reader = new VqfByteReader(bytes, this.maxBytes);
        const value = this.readValue(reader);
        reader.assertFinished();
        return value;
      }
      readValue(reader) {
        const tag = reader.readByte();
        let value;
        if (tag === 0)
          value = decodeString(reader.readBytes(reader.readUVarintNumber(reader.remaining)));
        else if (tag === 1)
          value = this.stringAt(reader.readUVarintNumber());
        else
          throw new Error("Unknown VQF string tag.");
        const ordinal = this.ordinalOf(value);
        const raw = encodeString(value, this.maxBytes);
        const shouldReference = ordinal !== void 0 && 1 + varintSize(ordinal) < 1 + varintSize(raw.length) + raw.length;
        if (tag === 1 !== shouldReference)
          throw new Error("Non-canonical VQF string reference.");
        return value;
      }
    };
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/event_codec.js
function codecLimits(options3 = {}) {
  const table = tableLimits(options3);
  const maxLogicalBytes = options3.maxLogicalBytes ?? 512 * 1024 * 1024;
  const maxPhysicalBytes = options3.maxPhysicalBytes ?? 512 * 1024 * 1024;
  const maxEvents = options3.maxEvents ?? table.maxEntries;
  const maxParents = options3.maxParents ?? table.maxEntries;
  const maxDigests = options3.maxDigests ?? table.maxEntries;
  const maxStrings = options3.maxStrings ?? table.maxEntries;
  checkBufferLimit(maxLogicalBytes);
  checkBufferLimit(maxPhysicalBytes);
  for (const [name, value] of Object.entries({
    maxEvents,
    maxParents,
    maxDigests,
    maxStrings
  })) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 1e6) {
      throw new RangeError(`Invalid VQF event codec ${name} limit.`);
    }
  }
  return {
    maxLogicalBytes,
    maxPhysicalBytes,
    maxEvents,
    maxParents,
    maxDigests,
    maxStrings,
    maxTableBytes: table.maxBytes
  };
}
function asRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value instanceof Uint8Array) {
    throw new Error(`Invalid VQF ${label}.`);
  }
  return value;
}
function asDigest(value, label) {
  if (typeof value !== "string")
    throw new Error(`Invalid VQF event ${label}.`);
  VqfDigestTable.build([value], { maxEntries: 1, maxBytes: 33 });
  return value;
}
function asSafeNumber(value, label) {
  if (typeof value !== "number" && typeof value !== "bigint") {
    throw new Error(`Invalid VQF event ${label}.`);
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0)
    throw new Error(`Invalid VQF event ${label}.`);
  return number;
}
function parseEvents(logicalPayload, limits) {
  if (logicalPayload.length > limits.maxLogicalBytes)
    throw new RangeError("VQF logical event payload exceeds its limit.");
  const value = decodeCanonicalCbor(logicalPayload);
  if (!Array.isArray(value))
    throw new Error("Invalid VQF event payload.");
  if (value.length > limits.maxEvents)
    throw new RangeError("VQF event count exceeds its limit.");
  let parentCount = 0;
  return value.map((entry) => {
    const record2 = asRecord(entry, "event record");
    const version2 = asSafeNumber(record2.version, "version");
    const id = asDigest(record2.id, "id");
    const transactionId = asDigest(record2.transactionId, "transaction ID");
    if (!Array.isArray(record2.parents))
      throw new Error("Invalid VQF event parents.");
    const parents = record2.parents.map((parent) => asDigest(parent, "parent digest"));
    parentCount += parents.length;
    if (parentCount > limits.maxParents)
      throw new RangeError("VQF event parent count exceeds its limit.");
    const actor = record2.actor;
    const actorCounter = asSafeNumber(record2.actorCounter, "actor counter");
    const kind3 = record2.kind;
    const target = asDigest(record2.target, "target");
    const payload = asDigest(record2.payload, "payload");
    const provenance = asRecord(record2.provenance, "event provenance");
    if (version2 !== 1 || typeof actor !== "string" || actor.length === 0 || actorCounter < 1 || typeof kind3 !== "string") {
      throw new Error("Invalid VQF event identity fields.");
    }
    const identity = {
      version: version2,
      transactionId,
      parents,
      actor,
      actorCounter,
      kind: kind3,
      target,
      payload,
      provenance
    };
    if (digestDomain("event", canonicalCbor(identity)) !== id)
      throw new Error("VQF event identity mismatch.");
    const extra = Object.fromEntries(Object.entries(record2).filter(([key4]) => !KNOWN_EVENT_KEYS.has(key4)));
    return {
      version: version2,
      id,
      transactionId,
      parents,
      actor,
      actorCounter,
      kind: kind3,
      target,
      payload,
      provenance,
      extra
    };
  });
}
function writeLengthDelimited(writer, bytes) {
  writer.writeUVarint(bytes.length);
  writer.writeBytes(bytes);
}
function readLengthDelimited(reader, maximum) {
  const length = reader.readUVarintNumber(Math.min(maximum, reader.remaining));
  return reader.readBytes(length);
}
function allDigests(events) {
  return events.flatMap((event) => [
    event.id,
    event.transactionId,
    ...event.parents,
    event.target,
    event.payload
  ]);
}
function encodeEvents(logicalPayload, limits) {
  const events = parseEvents(logicalPayload, limits);
  const digestTable = VqfDigestTable.build(allDigests(events), {
    maxEntries: limits.maxDigests,
    maxBytes: limits.maxTableBytes
  });
  const stringTable = VqfStringTable.build(events.flatMap((event) => [event.actor, event.kind]), { maxEntries: limits.maxStrings, maxBytes: limits.maxTableBytes });
  const writer = new VqfByteWriter(limits.maxPhysicalBytes);
  writer.writeByte(EVENT_CODEC_VERSION);
  writer.writeByte(0);
  writeLengthDelimited(writer, digestTable.encode());
  writeLengthDelimited(writer, stringTable.encode());
  writer.writeUVarint(events.length);
  let parentReferenceCount = 0;
  for (const event of events) {
    writer.writeUVarint(event.version);
    writer.writeUVarint(digestTable.ordinalOf(event.id));
    writer.writeUVarint(digestTable.ordinalOf(event.transactionId));
    writer.writeUVarint(event.parents.length);
    for (const parent of event.parents)
      writer.writeUVarint(digestTable.ordinalOf(parent));
    parentReferenceCount += event.parents.length;
    stringTable.writeValue(event.actor, writer);
    writer.writeUVarint(event.actorCounter);
    stringTable.writeValue(event.kind, writer);
    writer.writeUVarint(digestTable.ordinalOf(event.target));
    writer.writeUVarint(digestTable.ordinalOf(event.payload));
    writeLengthDelimited(writer, canonicalCbor(event.provenance));
    writeLengthDelimited(writer, canonicalCbor(event.extra));
  }
  const bytes = writer.finish();
  return {
    bytes,
    statistics: {
      logicalBytes: logicalPayload.length,
      physicalBytes: bytes.length,
      eventCount: events.length,
      parentReferenceCount,
      digestCount: digestTable.count,
      stringCount: stringTable.count
    }
  };
}
function cborHeadLength(value) {
  const integer2 = BigInt(value);
  if (integer2 < 24n)
    return 1;
  if (integer2 <= 0xffn)
    return 2;
  if (integer2 <= 0xffffn)
    return 3;
  if (integer2 <= 0xffffffffn)
    return 5;
  return 9;
}
function cborLength(value, maximum) {
  if (value === null || typeof value === "boolean")
    return 1;
  if (typeof value === "number" || typeof value === "bigint") {
    const integer2 = typeof value === "number" ? BigInt(value) : value;
    return cborHeadLength(integer2 >= 0n ? integer2 : -1n - integer2);
  }
  if (typeof value === "string") {
    const length2 = encodeString(value, maximum).length;
    return cborHeadLength(length2) + length2;
  }
  if (value instanceof Uint8Array)
    return cborHeadLength(value.length) + value.length;
  let length = cborHeadLength(Array.isArray(value) ? value.length : Object.keys(value).length);
  const children = Array.isArray(value) ? value : Object.entries(value).flatMap(([key4, entry]) => [key4, entry]);
  for (const child of children) {
    length += cborLength(child, maximum);
    if (length > maximum)
      throw new RangeError("VQF reconstructed event payload exceeds its limit.");
  }
  return length;
}
function decodeVqfEventPayload(physicalBody, options3 = {}) {
  if (!(physicalBody instanceof Uint8Array))
    throw new Error("Expected VQF event body bytes.");
  const limits = codecLimits(options3.limits);
  const reader = new VqfByteReader(physicalBody, limits.maxPhysicalBytes);
  if (reader.readByte() !== EVENT_CODEC_VERSION)
    throw new Error("Unsupported VQF event codec version.");
  if (reader.readByte() !== 0)
    throw new Error("Unsupported VQF event codec flags.");
  const digestTable = VqfDigestTable.decode(readLengthDelimited(reader, limits.maxTableBytes), { maxEntries: limits.maxDigests, maxBytes: limits.maxTableBytes });
  const stringTable = VqfStringTable.decode(readLengthDelimited(reader, limits.maxTableBytes), { maxEntries: limits.maxStrings, maxBytes: limits.maxTableBytes });
  const eventCount = reader.readUVarintNumber(limits.maxEvents);
  if (eventCount > reader.remaining)
    throw new Error("Truncated VQF event records.");
  const records = [];
  let parentReferenceCount = 0;
  for (let i2 = 0; i2 < eventCount; i2++) {
    const version2 = reader.readUVarintNumber();
    const id = digestTable.digestAt(reader.readUVarintNumber());
    const transactionId = digestTable.digestAt(reader.readUVarintNumber());
    const parentCount = reader.readUVarintNumber(limits.maxParents - parentReferenceCount);
    if (parentCount > reader.remaining)
      throw new Error("Truncated VQF event parents.");
    const parents = [];
    for (let j = 0; j < parentCount; j++)
      parents.push(digestTable.digestAt(reader.readUVarintNumber()));
    parentReferenceCount += parentCount;
    const actor = stringTable.readValue(reader);
    const actorCounter = reader.readUVarintNumber();
    const kind3 = stringTable.readValue(reader);
    const target = digestTable.digestAt(reader.readUVarintNumber());
    const payload = digestTable.digestAt(reader.readUVarintNumber());
    const provenance = asRecord(decodeCanonicalCbor(readLengthDelimited(reader, limits.maxLogicalBytes)), "event provenance");
    const extra = asRecord(decodeCanonicalCbor(readLengthDelimited(reader, limits.maxLogicalBytes)), "event extensions");
    if (Object.keys(extra).some((key4) => KNOWN_EVENT_KEYS.has(key4)))
      throw new Error("VQF event extensions contain a reserved key.");
    if (version2 !== 1 || actor.length === 0 || actorCounter < 1)
      throw new Error("Invalid VQF event identity fields.");
    const identity = {
      version: version2,
      transactionId,
      parents,
      actor,
      actorCounter,
      kind: kind3,
      target,
      payload,
      provenance
    };
    if (digestDomain("event", canonicalCbor(identity)) !== id)
      throw new Error("VQF event identity mismatch.");
    records.push({ ...extra, id, ...identity });
  }
  reader.assertFinished();
  const logicalLength = cborLength(records, limits.maxLogicalBytes);
  if (logicalLength > limits.maxLogicalBytes)
    throw new RangeError("VQF logical event payload exceeds its limit.");
  const logicalPayload = canonicalCbor(records);
  if (logicalPayload.length !== logicalLength)
    throw new Error("VQF event payload length accounting mismatch.");
  const canonical2 = encodeEvents(logicalPayload, limits);
  if (canonical2.bytes.length !== physicalBody.length || canonical2.bytes.some((byte, index) => byte !== physicalBody[index])) {
    throw new Error("Non-canonical VQF event body.");
  }
  return { logicalPayload, statistics: canonical2.statistics };
}
var EVENT_CODEC_VERSION, KNOWN_EVENT_KEYS;
var init_event_codec = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/event_codec.js"() {
    init_cbor();
    init_byte_reader();
    init_byte_writer();
    init_digest_table();
    init_string_table();
    init_table_utils();
    EVENT_CODEC_VERSION = 1;
    KNOWN_EVENT_KEYS = /* @__PURE__ */ new Set([
      "version",
      "id",
      "transactionId",
      "parents",
      "actor",
      "actorCounter",
      "kind",
      "target",
      "payload",
      "provenance"
    ]);
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/byte_factor.js
function findLowestByteOffset(source, target) {
  if (target.length > source.length)
    return void 0;
  outer: for (let offset2 = 0; offset2 <= source.length - target.length; offset2++) {
    for (let i2 = 0; i2 < target.length; i2++) {
      if (source[offset2 + i2] !== target[i2])
        continue outer;
    }
    return offset2;
  }
  return void 0;
}
var VqfByteStore;
var init_byte_factor = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/byte_factor.js"() {
    init_sha256();
    init_table_utils();
    VqfByteStore = class _VqfByteStore {
      constructor(blobs, references, logicalBytes) {
        this.blobs = blobs;
        this.references = references;
        this.logicalBytes = logicalBytes;
      }
      get count() {
        return this.blobs.length;
      }
      get ordinals() {
        return [...this.references];
      }
      get physicalBlobBytes() {
        return this.blobs.reduce((sum, blob) => sum + blob.length, 0);
      }
      /** Payload-only savings; record/table/envelope overhead is not included. */
      get duplicateBlobBytesSaved() {
        return this.logicalBytes - this.physicalBlobBytes;
      }
      static build(input, options3 = {}) {
        const limits = tableLimits(options3);
        const hash = options3.candidateHash ?? sha256Hex;
        const candidates2 = /* @__PURE__ */ new Map();
        const references = [];
        const unique = [];
        let logicalBytes = 0;
        for (const inputBytes of input) {
          if (references.length >= limits.maxEntries)
            throw new RangeError("VQF blobs exceed the entry limit.");
          if (!(inputBytes instanceof Uint8Array) || inputBytes.length > limits.maxBytes - logicalBytes)
            throw new RangeError("VQF blobs exceed the byte limit.");
          logicalBytes += inputBytes.length;
          const bytes = Uint8Array.from(inputBytes);
          const key4 = hash(options3.candidateHash ? bytes.slice() : bytes);
          const bucket = candidates2.get(key4) ?? [];
          let blob = bucket.find((candidate) => compareBytes(candidate, bytes) === 0);
          if (!blob) {
            blob = bytes;
            bucket.push(blob);
            candidates2.set(key4, bucket);
            unique.push(blob);
          }
          references.push(blob);
        }
        unique.sort(compareBytes);
        const ordinals = new Map(unique.map((blob, i2) => [blob, i2]));
        return new _VqfByteStore(unique, references.map((blob) => ordinals.get(blob)), logicalBytes);
      }
      blobAt(ordinal) {
        checkOrdinal(ordinal, this.count);
        return this.blobs[ordinal].slice();
      }
    };
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/object_codec.js
function codecLimits2(options3 = {}) {
  const table = tableLimits(options3);
  const maxLogicalBytes = options3.maxLogicalBytes ?? 512 * 1024 * 1024;
  const maxPhysicalBytes = options3.maxPhysicalBytes ?? 512 * 1024 * 1024;
  const maxObjects = options3.maxObjects ?? table.maxEntries;
  const maxDigests = options3.maxDigests ?? table.maxEntries;
  const maxStrings = options3.maxStrings ?? table.maxEntries;
  const maxBlobs = options3.maxBlobs ?? table.maxEntries;
  checkBufferLimit(maxLogicalBytes);
  checkBufferLimit(maxPhysicalBytes);
  for (const [name, value] of Object.entries({
    maxObjects,
    maxDigests,
    maxStrings,
    maxBlobs
  })) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 1e6) {
      throw new RangeError(`Invalid VQF object codec ${name} limit.`);
    }
  }
  return {
    maxLogicalBytes,
    maxPhysicalBytes,
    maxObjects,
    maxDigests,
    maxStrings,
    maxBlobs,
    maxTableBytes: table.maxBytes
  };
}
function asRecord2(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value instanceof Uint8Array) {
    throw new Error(`Invalid VQF ${label}.`);
  }
  return value;
}
function parseObjects(logicalPayload, limits) {
  if (logicalPayload.length > limits.maxLogicalBytes) {
    throw new RangeError("VQF logical object payload exceeds its limit.");
  }
  const value = decodeCanonicalCbor(logicalPayload);
  if (!Array.isArray(value))
    throw new Error("Invalid VQF object payload.");
  if (value.length > limits.maxObjects) {
    throw new RangeError("VQF object count exceeds its limit.");
  }
  return value.map((entry) => {
    const record2 = asRecord2(entry, "object record");
    const id = record2.id;
    const kind3 = record2.kind;
    const bytes = record2.bytes;
    const meta = asRecord2(record2.meta, "object metadata");
    if (typeof id !== "string" || typeof kind3 !== "string") {
      throw new Error("Invalid VQF object identity fields.");
    }
    if (!(bytes instanceof Uint8Array)) {
      throw new Error("Invalid VQF object bytes.");
    }
    VqfDigestTable.build([id], {
      maxEntries: 1,
      maxBytes: limits.maxTableBytes
    });
    if (digestDomain("object", canonicalCbor({ kind: kind3, bytes, meta })) !== id) {
      throw new Error("VQF object identity mismatch.");
    }
    const extra = Object.fromEntries(Object.entries(record2).filter(([key4]) => !KNOWN_OBJECT_KEYS.has(key4)));
    return { id, kind: kind3, bytes, meta, extra };
  });
}
function sourceBytesById(objects) {
  const sources = /* @__PURE__ */ new Map();
  for (const object2 of objects) {
    if (object2.kind !== "source")
      continue;
    const existing = sources.get(object2.id);
    if (existing === void 0)
      sources.set(object2.id, object2.bytes);
    else if (existing === null || compareBytes(existing, object2.bytes) !== 0)
      sources.set(object2.id, null);
  }
  return new Map([...sources].filter((entry) => entry[1] !== null));
}
function chooseSpans(objects, enabled) {
  const sources = sourceBytesById(objects);
  return objects.map((object2) => {
    if (!enabled || object2.kind !== "chunk")
      return void 0;
    const sourceId = object2.meta.sourceObject;
    if (typeof sourceId !== "string")
      return void 0;
    const source = sources.get(sourceId);
    if (!source)
      return void 0;
    const offset2 = findLowestByteOffset(source, object2.bytes);
    return offset2 === void 0 ? void 0 : { sourceId, offset: offset2, length: object2.bytes.length };
  });
}
function writeLengthDelimited2(writer, bytes) {
  writer.writeUVarint(bytes.length);
  writer.writeBytes(bytes);
}
function readLengthDelimited2(reader, maximum) {
  const length = reader.readUVarintNumber(Math.min(maximum, reader.remaining));
  return reader.readBytes(length);
}
function encodeObjects(logicalPayload, useSourceSpans, limits, selectedSpans) {
  const objects = parseObjects(logicalPayload, limits);
  const eligibleSpans = chooseSpans(objects, useSourceSpans);
  if (useSourceSpans && selectedSpans === void 0) {
    let selection = objects.map(() => false);
    let best = encodeObjects(logicalPayload, true, limits, selection);
    const groups = [];
    for (let i2 = 0; i2 < objects.length; i2++) {
      if (!eligibleSpans[i2])
        continue;
      const group = groups.find((indices) => compareBytes(objects[indices[0]].bytes, objects[i2].bytes) === 0);
      if (group)
        group.push(i2);
      else
        groups.push([i2]);
    }
    for (const group of groups) {
      const trialSelection = [...selection];
      for (const index of group)
        trialSelection[index] = true;
      const trial = encodeObjects(logicalPayload, true, limits, trialSelection);
      if (trial.bytes.length < best.bytes.length) {
        selection = trialSelection;
        best = trial;
      }
    }
    return best;
  }
  const spans = eligibleSpans.map((span, index) => selectedSpans?.[index] ? span : void 0);
  const storedObjects = [];
  const storedInputIndex = /* @__PURE__ */ new Map();
  for (let i2 = 0; i2 < objects.length; i2++) {
    if (spans[i2])
      continue;
    storedInputIndex.set(i2, storedObjects.length);
    storedObjects.push(i2);
  }
  const blobs = VqfByteStore.build(storedObjects.map((index) => objects[index].bytes), { maxEntries: limits.maxBlobs, maxBytes: limits.maxLogicalBytes });
  const blobOrdinals = blobs.ordinals;
  const sourceBlobOrdinals = /* @__PURE__ */ new Map();
  for (let i2 = 0; i2 < objects.length; i2++) {
    if (objects[i2].kind !== "source")
      continue;
    const inputIndex = storedInputIndex.get(i2);
    if (inputIndex === void 0)
      throw new Error("VQF source blob is missing.");
    const ordinal = blobOrdinals[inputIndex];
    const prior = sourceBlobOrdinals.get(objects[i2].id);
    if (prior === void 0)
      sourceBlobOrdinals.set(objects[i2].id, ordinal);
    else if (prior !== ordinal)
      sourceBlobOrdinals.delete(objects[i2].id);
  }
  const digestTable = VqfDigestTable.build(objects.map((object2) => object2.id), { maxEntries: limits.maxDigests, maxBytes: limits.maxTableBytes });
  const stringTable = VqfStringTable.build(objects.map((object2) => object2.kind), { maxEntries: limits.maxStrings, maxBytes: limits.maxTableBytes });
  const writer = new VqfByteWriter(limits.maxPhysicalBytes);
  writer.writeByte(OBJECT_CODEC_VERSION);
  writer.writeByte(useSourceSpans ? SOURCE_SPANS_FLAG : 0);
  writeLengthDelimited2(writer, digestTable.encode());
  writeLengthDelimited2(writer, stringTable.encode());
  writer.writeUVarint(blobs.count);
  for (let ordinal = 0; ordinal < blobs.count; ordinal++) {
    writeLengthDelimited2(writer, blobs.blobAt(ordinal));
  }
  writer.writeUVarint(objects.length);
  let sourceSpanBytesSaved = 0;
  let sourceSpanCount = 0;
  for (let i2 = 0; i2 < objects.length; i2++) {
    const object2 = objects[i2];
    writer.writeUVarint(digestTable.ordinalOf(object2.id));
    stringTable.writeValue(object2.kind, writer);
    const span = spans[i2];
    if (span) {
      const sourceOrdinal = sourceBlobOrdinals.get(span.sourceId);
      if (sourceOrdinal === void 0)
        throw new Error("VQF source span has no unambiguous source blob.");
      writer.writeByte(1);
      writer.writeUVarint(sourceOrdinal);
      writer.writeUVarint(span.offset);
      writer.writeUVarint(span.length);
      sourceSpanBytesSaved += span.length;
      sourceSpanCount++;
    } else {
      writer.writeByte(0);
      writer.writeUVarint(blobOrdinals[storedInputIndex.get(i2)]);
    }
    writeLengthDelimited2(writer, canonicalCbor(object2.meta));
    writeLengthDelimited2(writer, canonicalCbor(object2.extra));
  }
  const bytes = writer.finish();
  return {
    bytes,
    statistics: {
      logicalBytes: logicalPayload.length,
      physicalBytes: bytes.length,
      objectCount: objects.length,
      digestCount: digestTable.count,
      stringCount: stringTable.count,
      blobCount: blobs.count,
      duplicateBlobBytesSaved: blobs.duplicateBlobBytesSaved,
      sourceSpanBytesSaved,
      sourceSpanCount
    }
  };
}
function cborHeadLength2(value) {
  const integer2 = BigInt(value);
  if (integer2 < 24n)
    return 1;
  if (integer2 <= 0xffn)
    return 2;
  if (integer2 <= 0xffffn)
    return 3;
  if (integer2 <= 0xffffffffn)
    return 5;
  return 9;
}
function cborLength2(value, maximum) {
  if (value === null || typeof value === "boolean")
    return 1;
  if (typeof value === "number" || typeof value === "bigint") {
    const integer2 = typeof value === "number" ? BigInt(value) : value;
    return cborHeadLength2(integer2 >= 0n ? integer2 : -1n - integer2);
  }
  if (typeof value === "string") {
    const length2 = encodeString(value, maximum).length;
    return cborHeadLength2(length2) + length2;
  }
  if (value instanceof Uint8Array)
    return cborHeadLength2(value.length) + value.length;
  let length = cborHeadLength2(Array.isArray(value) ? value.length : Object.keys(value).length);
  const children = Array.isArray(value) ? value : Object.entries(value).flatMap(([key4, entry]) => [key4, entry]);
  for (const child of children) {
    length += cborLength2(child, maximum);
    if (length > maximum)
      throw new RangeError("VQF reconstructed object payload exceeds its limit.");
  }
  return length;
}
function decodeVqfObjectPayload(physicalBody, options3 = {}) {
  if (!(physicalBody instanceof Uint8Array)) {
    throw new Error("Expected VQF object body bytes.");
  }
  const limits = codecLimits2(options3.limits);
  const reader = new VqfByteReader(physicalBody, limits.maxPhysicalBytes);
  if (reader.readByte() !== OBJECT_CODEC_VERSION)
    throw new Error("Unsupported VQF object codec version.");
  const flags = reader.readByte();
  if ((flags & ~SOURCE_SPANS_FLAG) !== 0)
    throw new Error("Unsupported VQF object codec flags.");
  const useSourceSpans = (flags & SOURCE_SPANS_FLAG) !== 0;
  const digestTable = VqfDigestTable.decode(readLengthDelimited2(reader, limits.maxTableBytes), { maxEntries: limits.maxDigests, maxBytes: limits.maxTableBytes });
  const stringTable = VqfStringTable.decode(readLengthDelimited2(reader, limits.maxTableBytes), { maxEntries: limits.maxStrings, maxBytes: limits.maxTableBytes });
  const blobCount = reader.readUVarintNumber(limits.maxBlobs);
  if (blobCount > reader.remaining)
    throw new Error("Truncated VQF object blob table.");
  const blobs = [];
  let blobBytes = 0;
  for (let i2 = 0; i2 < blobCount; i2++) {
    const blob = readLengthDelimited2(reader, limits.maxLogicalBytes - blobBytes);
    blobBytes += blob.length;
    if (i2 > 0 && compareBytes(blobs[i2 - 1], blob) >= 0)
      throw new Error("VQF object blobs are not strictly sorted.");
    blobs.push(blob);
  }
  const objectCount = reader.readUVarintNumber(limits.maxObjects);
  if (objectCount > reader.remaining)
    throw new Error("Truncated VQF object records.");
  const records = [];
  let sourceSpanBytesSaved = 0;
  let sourceSpanCount = 0;
  for (let i2 = 0; i2 < objectCount; i2++) {
    const id = digestTable.digestAt(reader.readUVarintNumber());
    const kind3 = stringTable.readValue(reader);
    const mode = reader.readByte();
    let bytes;
    if (mode === 0) {
      const ordinal = reader.readUVarintNumber();
      if (ordinal >= blobs.length)
        throw new RangeError("Invalid VQF object blob ordinal.");
      bytes = blobs[ordinal];
    } else if (mode === 1 && useSourceSpans) {
      const ordinal = reader.readUVarintNumber();
      if (ordinal >= blobs.length)
        throw new RangeError("Invalid VQF source blob ordinal.");
      const source = blobs[ordinal];
      const offset2 = reader.readUVarintNumber(source.length);
      const length = reader.readUVarintNumber(source.length - offset2);
      bytes = source.slice(offset2, offset2 + length);
      sourceSpanBytesSaved += length;
      sourceSpanCount++;
    } else {
      throw new Error("Invalid VQF object byte mode.");
    }
    const metaBytes = readLengthDelimited2(reader, limits.maxLogicalBytes);
    const extraBytes = readLengthDelimited2(reader, limits.maxLogicalBytes);
    const meta = asRecord2(decodeCanonicalCbor(metaBytes), "object metadata");
    const extra = asRecord2(decodeCanonicalCbor(extraBytes), "object extensions");
    if (Object.keys(extra).some((key4) => KNOWN_OBJECT_KEYS.has(key4)))
      throw new Error("VQF object extensions contain a reserved key.");
    const record2 = { ...extra, id, kind: kind3, bytes, meta };
    if (digestDomain("object", canonicalCbor({ kind: kind3, bytes, meta })) !== id) {
      throw new Error("VQF object identity mismatch.");
    }
    records.push(record2);
  }
  reader.assertFinished();
  const logicalLength = cborLength2(records, limits.maxLogicalBytes);
  if (logicalLength > limits.maxLogicalBytes)
    throw new RangeError("VQF reconstructed object payload exceeds its limit.");
  const logicalPayload = canonicalCbor(records);
  if (logicalPayload.length !== logicalLength)
    throw new Error("VQF object payload length calculation mismatch.");
  const canonical2 = encodeObjects(logicalPayload, useSourceSpans, limits);
  if (compareBytes(canonical2.bytes, physicalBody) !== 0)
    throw new Error("Non-canonical VQF object encoding.");
  return {
    logicalPayload,
    statistics: {
      ...canonical2.statistics,
      sourceSpanBytesSaved,
      sourceSpanCount
    }
  };
}
var OBJECT_CODEC_VERSION, SOURCE_SPANS_FLAG, KNOWN_OBJECT_KEYS;
var init_object_codec = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/object_codec.js"() {
    init_cbor();
    init_byte_reader();
    init_byte_writer();
    init_byte_factor();
    init_digest_table();
    init_string_table();
    init_table_utils();
    OBJECT_CODEC_VERSION = 1;
    SOURCE_SPANS_FLAG = 1;
    KNOWN_OBJECT_KEYS = /* @__PURE__ */ new Set(["id", "kind", "bytes", "meta"]);
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/integer_list.js
function writeIncreasingUIntList(values, writer) {
  if (!Array.isArray(values))
    throw new Error("Expected VQF integer list.");
  writer.writeUVarint(values.length);
  let previous = -1;
  for (let i2 = 0; i2 < values.length; i2++) {
    const value = values[i2];
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError("Invalid VQF integer list value.");
    }
    if (i2 === 0) {
      if (value === Number.MAX_SAFE_INTEGER) {
        throw new RangeError("VQF integer list first value overflows.");
      }
      writer.writeUVarint(value + 1);
    } else {
      if (value <= previous) {
        throw new Error("VQF integer list is not strictly increasing.");
      }
      writer.writeUVarint(value - previous);
    }
    previous = value;
  }
}
function readIncreasingUIntList(reader, options3) {
  const maxCount = options3.maxCount;
  const maxValue = options3.maxValue;
  if (!Number.isSafeInteger(maxCount) || maxCount < 0) {
    throw new RangeError("Invalid VQF integer list count limit.");
  }
  if (!Number.isSafeInteger(maxValue) || maxValue < 0) {
    throw new RangeError("Invalid VQF integer list value limit.");
  }
  const count = reader.readUVarintNumber(maxCount);
  if (count > reader.remaining)
    throw new Error("Truncated VQF integer list.");
  const values = [];
  let previous = -1;
  for (let i2 = 0; i2 < count; i2++) {
    const delta = reader.readUVarintNumber();
    if (delta < 1)
      throw new Error("Invalid VQF integer list delta.");
    let value;
    if (i2 === 0)
      value = delta - 1;
    else {
      if (previous > Number.MAX_SAFE_INTEGER - delta) {
        throw new RangeError("VQF integer list value overflows.");
      }
      value = previous + delta;
    }
    if (value > maxValue) {
      throw new RangeError("VQF integer list value exceeds its limit.");
    }
    values.push(value);
    previous = value;
  }
  return values;
}
var init_integer_list = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/integer_list.js"() {
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/query_index_codec.js
function codecLimits3(options3 = {}) {
  const table = tableLimits(options3);
  const maxLogicalBytes = options3.maxLogicalBytes ?? 512 * 1024 * 1024;
  const maxPhysicalBytes = options3.maxPhysicalBytes ?? 512 * 1024 * 1024;
  const maxObjects = options3.maxObjects ?? table.maxEntries;
  const maxPostings = options3.maxPostings ?? table.maxEntries;
  const maxKeys = options3.maxKeys ?? table.maxEntries;
  const maxDigests = options3.maxDigests ?? table.maxEntries;
  const maxStrings = options3.maxStrings ?? table.maxEntries;
  checkBufferLimit(maxLogicalBytes);
  checkBufferLimit(maxPhysicalBytes);
  for (const [name, value] of Object.entries({
    maxObjects,
    maxPostings,
    maxKeys,
    maxDigests,
    maxStrings
  })) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 1e6) {
      throw new RangeError(`Invalid VQF query-index codec ${name} limit.`);
    }
  }
  return {
    maxLogicalBytes,
    maxPhysicalBytes,
    maxObjects,
    maxPostings,
    maxKeys,
    maxDigests,
    maxStrings,
    maxTableBytes: table.maxBytes
  };
}
function asRecord3(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value instanceof Uint8Array) {
    throw new Error(`Invalid VQF ${label}.`);
  }
  return value;
}
function asDigest2(value, label) {
  if (typeof value !== "string")
    throw new Error(`Invalid VQF query-index ${label}.`);
  VqfDigestTable.build([value], { maxEntries: 1, maxBytes: 33 });
  return value;
}
function compareUtf82(left, right) {
  return compareBytes(encodeString(left, Number.MAX_SAFE_INTEGER), encodeString(right, Number.MAX_SAFE_INTEGER));
}
function asSortedDigests(value, allowed, label, maximum) {
  if (!Array.isArray(value))
    throw new Error(`Invalid VQF ${label}.`);
  if (value.length > maximum)
    throw new RangeError(`VQF ${label} exceed their limit.`);
  const ids = value.map((entry) => asDigest2(entry, label));
  for (let i2 = 0; i2 < ids.length; i2++) {
    if (i2 > 0 && compareUtf82(ids[i2 - 1], ids[i2]) >= 0)
      throw new Error(`VQF ${label} are not strictly sorted.`);
    if (allowed && !allowed.has(ids[i2]))
      throw new Error(`VQF ${label} reference unknown objects.`);
  }
  return ids;
}
function asPostings(value, objectIds, label, limits, postingCount) {
  const record2 = asRecord3(value, label);
  const keys = Object.keys(record2).sort(compareUtf82);
  if (keys.length > limits.maxKeys)
    throw new RangeError(`VQF ${label} exceed their key limit.`);
  const out = {};
  for (const key4 of keys) {
    encodeString(key4, limits.maxLogicalBytes);
    const ids = asSortedDigests(record2[key4], objectIds, `${label} postings`, limits.maxPostings - postingCount.value);
    postingCount.value += ids.length;
    if (postingCount.value > limits.maxPostings)
      throw new RangeError("VQF query-index postings exceed their limit.");
    out[key4] = ids;
  }
  return out;
}
function parseIndex(logicalPayload, limits) {
  if (logicalPayload.length > limits.maxLogicalBytes)
    throw new RangeError("VQF logical query-index payload exceeds its limit.");
  const record2 = asRecord3(decodeCanonicalCbor(logicalPayload), "query-index payload");
  const version2 = record2.version;
  if (version2 !== 1 && version2 !== 1n)
    throw new Error("Unsupported VQF query-index version.");
  const stateRoot2 = asDigest2(record2.stateRoot, "state root");
  const objectIds = asSortedDigests(record2.objectIds, void 0, "query-index object IDs", limits.maxObjects);
  const allowed = new Set(objectIds);
  const postingCount = { value: 0 };
  const kindPostings = asPostings(record2.kindPostings, allowed, "kind postings", limits, postingCount);
  const fieldPostings = asPostings(record2.fieldPostings, allowed, "field postings", limits, postingCount);
  const indexRoot = asDigest2(record2.indexRoot, "index root");
  const body = {
    fieldPostings,
    kindPostings,
    objectIds,
    stateRoot: stateRoot2,
    version: 1
  };
  if (digestDomain("query-index", canonicalCbor(body)) !== indexRoot)
    throw new Error("VQF query-index root mismatch.");
  return {
    version: 1,
    stateRoot: stateRoot2,
    objectIds,
    kindPostings,
    fieldPostings,
    indexRoot
  };
}
function writeLengthDelimited3(writer, bytes) {
  writer.writeUVarint(bytes.length);
  writer.writeBytes(bytes);
}
function readLengthDelimited3(reader, maximum) {
  const length = reader.readUVarintNumber(Math.min(maximum, reader.remaining));
  return reader.readBytes(length);
}
function postingKeys(index) {
  return [
    ...Object.keys(index.kindPostings),
    ...Object.keys(index.fieldPostings)
  ];
}
function writePostings(writer, postings, objectOrdinals, stringTable, maxPostings) {
  const keys = Object.keys(postings).sort(compareUtf82);
  writer.writeUVarint(keys.length);
  let postingIdCount = 0;
  for (const key4 of keys) {
    stringTable.writeValue(key4, writer);
    const ordinals = postings[key4].map((id) => {
      const ordinal = objectOrdinals.get(id);
      if (ordinal === void 0)
        throw new Error("VQF query-index posting references an unknown object.");
      return ordinal;
    });
    postingIdCount += ordinals.length;
    if (postingIdCount > maxPostings)
      throw new RangeError("VQF query-index postings exceed their limit.");
    writeIncreasingUIntList(ordinals, writer);
  }
  return postingIdCount;
}
function readPostings(reader, objectIds, stringTable, limits, postingCount) {
  const keyCount = reader.readUVarintNumber(limits.maxKeys);
  const out = {};
  let previousKey;
  for (let i2 = 0; i2 < keyCount; i2++) {
    const key4 = stringTable.readValue(reader);
    if (previousKey !== void 0 && compareUtf82(previousKey, key4) >= 0)
      throw new Error("VQF query-index posting keys are not strictly sorted.");
    const remaining = limits.maxPostings - postingCount.value;
    const maxCount = objectIds.length === 0 ? 0 : Math.min(remaining, objectIds.length);
    const ordinals = readIncreasingUIntList(reader, {
      maxCount,
      maxValue: objectIds.length === 0 ? 0 : objectIds.length - 1
    });
    postingCount.value += ordinals.length;
    if (postingCount.value > limits.maxPostings)
      throw new RangeError("VQF query-index postings exceed their limit.");
    out[key4] = ordinals.map((ordinal) => {
      if (ordinal >= objectIds.length)
        throw new RangeError("Invalid VQF query-index object ordinal.");
      return objectIds[ordinal];
    });
    previousKey = key4;
  }
  return out;
}
function encodeIndex(logicalPayload, limits) {
  const index = parseIndex(logicalPayload, limits);
  const digestTable = VqfDigestTable.build([...index.objectIds, index.stateRoot, index.indexRoot], { maxEntries: limits.maxDigests, maxBytes: limits.maxTableBytes });
  const stringTable = VqfStringTable.build(postingKeys(index), {
    maxEntries: limits.maxStrings,
    maxBytes: limits.maxTableBytes
  });
  const objectOrdinals = new Map(index.objectIds.map((id, i2) => [id, i2]));
  const writer = new VqfByteWriter(limits.maxPhysicalBytes);
  writer.writeByte(QUERY_INDEX_CODEC_VERSION);
  writer.writeByte(0);
  writeLengthDelimited3(writer, digestTable.encode());
  writeLengthDelimited3(writer, stringTable.encode());
  writer.writeUVarint(index.objectIds.length);
  for (const id of index.objectIds)
    writer.writeUVarint(digestTable.ordinalOf(id));
  const kindPostingIds = writePostings(writer, index.kindPostings, objectOrdinals, stringTable, limits.maxPostings);
  const fieldPostingIds = writePostings(writer, index.fieldPostings, objectOrdinals, stringTable, limits.maxPostings - kindPostingIds);
  writer.writeUVarint(digestTable.ordinalOf(index.stateRoot));
  writer.writeUVarint(digestTable.ordinalOf(index.indexRoot));
  const bytes = writer.finish();
  return {
    bytes,
    statistics: {
      logicalBytes: logicalPayload.length,
      physicalBytes: bytes.length,
      objectCount: index.objectIds.length,
      kindKeyCount: Object.keys(index.kindPostings).length,
      fieldKeyCount: Object.keys(index.fieldPostings).length,
      postingIdCount: kindPostingIds + fieldPostingIds,
      digestCount: digestTable.count,
      stringCount: stringTable.count
    }
  };
}
function cborHeadLength3(value) {
  const integer2 = BigInt(value);
  if (integer2 < 24n)
    return 1;
  if (integer2 <= 0xffn)
    return 2;
  if (integer2 <= 0xffffn)
    return 3;
  if (integer2 <= 0xffffffffn)
    return 5;
  return 9;
}
function cborLength3(value, maximum) {
  if (value === null || typeof value === "boolean")
    return 1;
  if (typeof value === "number" || typeof value === "bigint") {
    const integer2 = typeof value === "number" ? BigInt(value) : value;
    return cborHeadLength3(integer2 >= 0n ? integer2 : -1n - integer2);
  }
  if (typeof value === "string") {
    const length2 = encodeString(value, maximum).length;
    return cborHeadLength3(length2) + length2;
  }
  if (value instanceof Uint8Array)
    return cborHeadLength3(value.length) + value.length;
  let length = cborHeadLength3(Array.isArray(value) ? value.length : Object.keys(value).length);
  const children = Array.isArray(value) ? value : Object.entries(value).flatMap(([key4, entry]) => [key4, entry]);
  for (const child of children) {
    length += cborLength3(child, maximum);
    if (length > maximum)
      throw new RangeError("VQF reconstructed query-index payload exceeds its limit.");
  }
  return length;
}
function decodeVqfQueryIndexPayload(physicalBody, options3 = {}) {
  if (!(physicalBody instanceof Uint8Array))
    throw new Error("Expected VQF query-index body bytes.");
  const limits = codecLimits3(options3.limits);
  const reader = new VqfByteReader(physicalBody, limits.maxPhysicalBytes);
  if (reader.readByte() !== QUERY_INDEX_CODEC_VERSION)
    throw new Error("Unsupported VQF query-index codec version.");
  if (reader.readByte() !== 0)
    throw new Error("Unsupported VQF query-index codec flags.");
  const digestTable = VqfDigestTable.decode(readLengthDelimited3(reader, limits.maxTableBytes), { maxEntries: limits.maxDigests, maxBytes: limits.maxTableBytes });
  const stringTable = VqfStringTable.decode(readLengthDelimited3(reader, limits.maxTableBytes), { maxEntries: limits.maxStrings, maxBytes: limits.maxTableBytes });
  const objectCount = reader.readUVarintNumber(limits.maxObjects);
  if (objectCount > reader.remaining)
    throw new Error("Truncated VQF query-index object IDs.");
  const objectIds = [];
  for (let i2 = 0; i2 < objectCount; i2++) {
    const id = digestTable.digestAt(reader.readUVarintNumber());
    if (i2 > 0 && compareUtf82(objectIds[i2 - 1], id) >= 0)
      throw new Error("VQF query-index object IDs are not strictly sorted.");
    objectIds.push(id);
  }
  const postingCount = { value: 0 };
  const kindPostings = readPostings(reader, objectIds, stringTable, limits, postingCount);
  const fieldPostings = readPostings(reader, objectIds, stringTable, limits, postingCount);
  const stateRoot2 = digestTable.digestAt(reader.readUVarintNumber());
  const indexRoot = digestTable.digestAt(reader.readUVarintNumber());
  reader.assertFinished();
  const body = {
    fieldPostings,
    kindPostings,
    objectIds,
    stateRoot: stateRoot2,
    version: 1
  };
  if (digestDomain("query-index", canonicalCbor(body)) !== indexRoot)
    throw new Error("VQF query-index root mismatch.");
  const reconstructed = {
    fieldPostings,
    indexRoot,
    kindPostings,
    objectIds,
    stateRoot: stateRoot2,
    version: 1
  };
  const logicalLength = cborLength3(reconstructed, limits.maxLogicalBytes);
  if (logicalLength > limits.maxLogicalBytes)
    throw new RangeError("VQF logical query-index payload exceeds its limit.");
  const logicalPayload = canonicalCbor(reconstructed);
  if (logicalPayload.length !== logicalLength)
    throw new Error("VQF query-index payload length accounting mismatch.");
  const canonical2 = encodeIndex(logicalPayload, limits);
  if (canonical2.bytes.length !== physicalBody.length || canonical2.bytes.some((byte, index) => byte !== physicalBody[index])) {
    throw new Error("Non-canonical VQF query-index body.");
  }
  return { logicalPayload, statistics: canonical2.statistics };
}
var QUERY_INDEX_CODEC_VERSION;
var init_query_index_codec = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/query_index_codec.js"() {
    init_cbor();
    init_byte_reader();
    init_byte_writer();
    init_digest_table();
    init_integer_list();
    init_string_table();
    init_table_utils();
    QUERY_INDEX_CODEC_VERSION = 1;
  }
});

// knolo/node_modules/@knolo/core/dist/compression/vqf1/envelope.js
function digestBytes3(digest3) {
  if (!/^sha256-[0-9a-f]{64}$/.test(digest3))
    throw new Error("Invalid VQF digest.");
  const bytes = new Uint8Array(32);
  for (let i2 = 0; i2 < bytes.length; i2++)
    bytes[i2] = Number.parseInt(digest3.slice(7 + i2 * 2, 9 + i2 * 2), 16);
  return bytes;
}
function equalBytes(left, right) {
  return left.length === right.length && left.every((byte, i2) => byte === right[i2]);
}
function isVqfEnvelope(bytes) {
  return bytes instanceof Uint8Array && bytes.length >= 4 && equalBytes(bytes.subarray(0, 4), ENVELOPE_MAGIC);
}
function physicalDigest(body) {
  return digestBytes3(digestDomain("vqf-physical", body));
}
function decodeBody(codecKind, body) {
  if (codecKind === VQF_OBJECT_CODEC_KIND)
    return decodeVqfObjectPayload(body);
  if (codecKind === VQF_EVENT_CODEC_KIND)
    return decodeVqfEventPayload(body);
  if (codecKind === VQF_QUERY_INDEX_CODEC_KIND)
    return decodeVqfQueryIndexPayload(body);
  throw new Error("Unsupported VQF envelope codec kind.");
}
function decodeVqfEnvelope(bytes, expectedCodecKind) {
  if (!(bytes instanceof Uint8Array))
    throw new Error("Expected VQF envelope bytes.");
  checkBufferLimit(bytes.length);
  if (bytes.length < VQF_ENVELOPE_HEADER_SIZE)
    throw new Error("Truncated VQF envelope.");
  const reader = new VqfByteReader(bytes);
  if (!equalBytes(reader.readBytes(4), ENVELOPE_MAGIC))
    throw new Error("Invalid VQF envelope magic.");
  if (reader.readByte() !== ENVELOPE_VERSION)
    throw new Error("Unsupported VQF envelope version.");
  const codecKind = reader.readByte();
  if (codecKind !== expectedCodecKind)
    throw new Error("VQF envelope codec kind does not match its segment.");
  if (reader.readUint16LE() !== 0)
    throw new Error("Unsupported VQF envelope flags.");
  const logicalLength = reader.readUint64LE();
  const bodyLength = reader.readUint64LE();
  if (logicalLength > BigInt(512 * 1024 * 1024) || bodyLength > BigInt(bytes.length - VQF_ENVELOPE_HEADER_SIZE) || bodyLength !== BigInt(bytes.length - VQF_ENVELOPE_HEADER_SIZE)) {
    throw new Error("Invalid VQF envelope lengths.");
  }
  const declaredDigest = reader.readBytes(32);
  const body = reader.readBytes(Number(bodyLength));
  reader.assertFinished();
  if (!equalBytes(declaredDigest, physicalDigest(body)))
    throw new Error("VQF physical body digest mismatch.");
  const decoded = decodeBody(codecKind, body);
  if (decoded.logicalPayload.length !== Number(logicalLength))
    throw new Error("VQF logical payload length mismatch.");
  return {
    logicalPayload: decoded.logicalPayload,
    body,
    statistics: decoded.statistics
  };
}
var ENVELOPE_MAGIC, ENVELOPE_VERSION, VQF_ENVELOPE_HEADER_SIZE, VQF_OBJECT_CODEC_KIND, VQF_EVENT_CODEC_KIND, VQF_QUERY_INDEX_CODEC_KIND;
var init_envelope = __esm({
  "knolo/node_modules/@knolo/core/dist/compression/vqf1/envelope.js"() {
    init_cbor();
    init_byte_reader();
    init_event_codec();
    init_object_codec();
    init_query_index_codec();
    ENVELOPE_MAGIC = Uint8Array.of(86, 81, 70, 49);
    ENVELOPE_VERSION = 1;
    VQF_ENVELOPE_HEADER_SIZE = 56;
    VQF_OBJECT_CODEC_KIND = 1;
    VQF_EVENT_CODEC_KIND = 2;
    VQF_QUERY_INDEX_CODEC_KIND = 3;
  }
});

// knolo/node_modules/@knolo/core/dist/knowledge_image_format.js
var KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE, V5_OPTIONAL_SEGMENT_VQF_QUERY_INDEX;
var init_knowledge_image_format = __esm({
  "knolo/node_modules/@knolo/core/dist/knowledge_image_format.js"() {
    KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE = 48;
    V5_OPTIONAL_SEGMENT_VQF_QUERY_INDEX = 129;
  }
});

// knolo/node_modules/@knolo/core/dist/knowledge_query_index_logic.js
function createKnowledgeQueryIndexV5(image) {
  const objectIds = image.objects.map((object2) => object2.id).sort(compareUtf83);
  const kindPostings = {};
  const fieldPostings = {};
  for (const object2 of image.objects) {
    addPosting(kindPostings, object2.kind, object2.id);
    addFieldPosting(fieldPostings, "id", object2.id, object2.id);
    addFieldPosting(fieldPostings, "kind", object2.kind, object2.id);
    for (const [key4, value] of Object.entries(object2.meta)) {
      if (isScalar(value))
        addFieldPosting(fieldPostings, `meta.${key4.toLowerCase()}`, value, object2.id);
    }
  }
  normalizePostings(kindPostings);
  normalizePostings(fieldPostings);
  const body = {
    fieldPostings,
    kindPostings,
    objectIds,
    stateRoot: image.stateRoot,
    version: 1
  };
  return {
    ...body,
    indexRoot: digestDomain("query-index", canonicalCbor(body))
  };
}
function verifyKnowledgeQueryIndexV5(image, index) {
  if (!index || index.version !== 1 || index.stateRoot !== image.stateRoot || !Array.isArray(index.objectIds) || !isDigest(index.indexRoot))
    throw new Error("Malformed V5 query index.");
  validateSortedIds(index.objectIds, "V5 query index object IDs");
  validatePostings(index.kindPostings, index.objectIds, "V5 query index kind postings");
  validatePostings(index.fieldPostings, index.objectIds, "V5 query index field postings");
  const body = {
    fieldPostings: index.fieldPostings,
    kindPostings: index.kindPostings,
    objectIds: index.objectIds,
    stateRoot: index.stateRoot,
    version: 1
  };
  if (digestDomain("query-index", canonicalCbor(body)) !== index.indexRoot)
    throw new Error("V5 query index root mismatch.");
  const expected = createKnowledgeQueryIndexV5(image);
  if (expected.indexRoot !== index.indexRoot)
    throw new Error("V5 query index contents do not match the image.");
}
function queryIndexFromKnowledgeImageV5(image) {
  const segment2 = image.segments.find((entry) => entry.kind === V5_OPTIONAL_SEGMENT_VQF_QUERY_INDEX);
  if (!segment2)
    return void 0;
  const payload = image.bytes.slice(segment2.offset + KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE, segment2.offset + segment2.length);
  const index = deserializeKnowledgeQueryIndexV1(payload);
  verifyKnowledgeQueryIndexV5(image, index);
  return index;
}
function deserializeKnowledgeQueryIndexV1(bytes) {
  const payload = isVqfEnvelope(bytes) ? decodeVqfEnvelope(bytes, VQF_QUERY_INDEX_CODEC_KIND).logicalPayload : bytes;
  const value = asRecord4(decodeCanonicalCbor(payload));
  const index = {
    version: asNumber(value.version),
    stateRoot: asDigest3(value.stateRoot),
    objectIds: asIds(value.objectIds),
    kindPostings: asPostings2(value.kindPostings),
    fieldPostings: asPostings2(value.fieldPostings),
    indexRoot: asDigest3(value.indexRoot)
  };
  if (index.version !== 1)
    throw new Error("Unsupported V5 query index version.");
  validateSortedIds(index.objectIds, "V5 query index object IDs");
  validatePostings(index.kindPostings, index.objectIds, "V5 query index kind postings");
  validatePostings(index.fieldPostings, index.objectIds, "V5 query index field postings");
  const body = {
    fieldPostings: index.fieldPostings,
    kindPostings: index.kindPostings,
    objectIds: index.objectIds,
    stateRoot: index.stateRoot,
    version: 1
  };
  if (digestDomain("query-index", canonicalCbor(body)) !== index.indexRoot)
    throw new Error("V5 query index root mismatch.");
  return index;
}
function candidateObjectIdsForKnowledgeQueryIndexV1(index, plan) {
  let candidate;
  const intersect = (ids) => {
    if (!ids) {
      candidate = /* @__PURE__ */ new Set();
      return;
    }
    if (!candidate)
      candidate = new Set(ids);
    else
      candidate = new Set(ids.filter((id) => candidate?.has(id)));
  };
  if (plan.kind !== null)
    intersect(index.kindPostings[plan.kind]);
  for (const filter of plan.filters)
    intersect(index.fieldPostings[indexKey(filter.field, filter.value)]);
  return candidate ?? new Set(index.objectIds);
}
function addPosting(postings, key4, id) {
  (postings[key4] ??= []).push(id);
}
function addFieldPosting(postings, field, value, id) {
  addPosting(postings, indexKey(field, value), id);
}
function normalizePostings(postings) {
  for (const ids of Object.values(postings))
    ids.sort(compareUtf83);
}
function indexKey(field, value) {
  return `${field.length}:${field}|${scalarKey(value)}`;
}
function scalarKey(value) {
  if (value === null)
    return "null";
  if (typeof value === "string") {
    const normalized = value.toLowerCase().replace(/\s+/gu, " ").trim();
    return `string:${normalized.length}:${normalized}`;
  }
  if (typeof value === "boolean")
    return `boolean:${value ? "1" : "0"}`;
  if (typeof value === "bigint")
    return `bigint:${value.toString()}`;
  if (typeof value === "number" && Number.isSafeInteger(value))
    return `number:${value}`;
  return `unsupported:${String(value)}`;
}
function isScalar(value) {
  return value === null || typeof value === "boolean" || typeof value === "number" && Number.isSafeInteger(value) || typeof value === "string" || typeof value === "bigint";
}
function compareUtf83(left, right) {
  const a = new TextEncoder().encode(left);
  const b2 = new TextEncoder().encode(right);
  for (let i2 = 0; i2 < Math.min(a.length, b2.length); i2++)
    if (a[i2] !== b2[i2])
      return a[i2] - b2[i2];
  return a.length - b2.length;
}
function isDigest(value) {
  if (typeof value !== "string")
    return false;
  try {
    digestBytes(value);
    return true;
  } catch {
    return false;
  }
}
function asRecord4(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value instanceof Uint8Array)
    throw new Error("Malformed V5 query index record.");
  return value;
}
function asNumber(value) {
  const number = typeof value === "bigint" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isSafeInteger(number))
    throw new Error("Malformed V5 query index integer.");
  return number;
}
function asDigest3(value) {
  if (typeof value !== "string" || !isDigest(value))
    throw new Error("Malformed V5 query index digest.");
  return value;
}
function asIds(value) {
  if (!Array.isArray(value))
    throw new Error("Malformed V5 query index IDs.");
  return value.map(asDigest3);
}
function asPostings2(value) {
  const record2 = asRecord4(value);
  const out = {};
  for (const [key4, ids] of Object.entries(record2))
    out[key4] = asIds(ids);
  return out;
}
function validateSortedIds(ids, label) {
  for (let i2 = 0; i2 < ids.length; i2++) {
    if (!isDigest(ids[i2]) || i2 > 0 && compareUtf83(ids[i2 - 1], ids[i2]) >= 0)
      throw new Error(`${label} are not strictly sorted.`);
  }
}
function validatePostings(postings, objectIds, label) {
  if (!postings || typeof postings !== "object" || Array.isArray(postings))
    throw new Error(`${label} are malformed.`);
  const allowed = new Set(objectIds);
  for (const ids of Object.values(postings)) {
    validateSortedIds(ids, label);
    if (ids.some((id) => !allowed.has(id)))
      throw new Error(`${label} reference unknown objects.`);
  }
}
var init_knowledge_query_index_logic = __esm({
  "knolo/node_modules/@knolo/core/dist/knowledge_query_index_logic.js"() {
    init_cbor();
    init_knowledge_image_format();
    init_envelope();
  }
});

// knolo/node_modules/@knolo/core/dist/knowledge_image_v5.js
function knowledgePolicyRootV5(policy) {
  if (policy.version !== 1 || policy.default !== "allow" && policy.default !== "deny")
    throw new Error("Unsupported V5 policy.");
  const rules4 = policy.rules ?? [];
  for (const rule of rules4) {
    if (rule.effect !== "allow" && rule.effect !== "deny" || rule.action !== "query" && rule.action !== "read")
      throw new Error("Invalid V5 policy rule.");
    if (rule.principal !== void 0 && (!rule.principal || typeof rule.principal !== "string"))
      throw new Error("Invalid V5 policy principal.");
    if (rule.kind !== void 0 && (!rule.kind || typeof rule.kind !== "string"))
      throw new Error("Invalid V5 policy kind.");
  }
  const normalizedRules = [...rules4].sort((left, right) => compareUtf8(policyRuleKey(left), policyRuleKey(right))).map((rule) => {
    const normalized = {
      action: rule.action,
      effect: rule.effect
    };
    if (rule.kind !== void 0)
      normalized.kind = rule.kind.toLowerCase();
    if (rule.principal !== void 0)
      normalized.principal = rule.principal;
    return normalized;
  });
  const body = normalizedRules.length > 0 ? { default: policy.default, rules: normalizedRules } : { default: policy.default };
  return digestDomain("policy", canonicalCbor(body));
}
function policyRuleKey(rule) {
  return `${rule.effect}\0${rule.action}\0${rule.principal ?? ""}\0${rule.kind?.toLowerCase() ?? ""}`;
}
function mountKnowledgeImageV5(input) {
  const bytes = asBytes(input);
  const parsed = parseKnowledgeImage(bytes);
  return { bytes: bytes.slice(), ...parsed };
}
function openKnowledgeImageV5(input) {
  const ownedBytes = asBytes(input).slice();
  const verified = mountKnowledgeImageV5(ownedBytes);
  const objects = new Map(verified.objects.map((object2) => [object2.id, object2]));
  return {
    stateRoot: verified.stateRoot,
    commitDigest: verified.commitDigest,
    get commit() {
      return cloneKnowledgeCommit(verified.commit);
    },
    getObject(id) {
      const object2 = objects.get(id);
      return object2 ? {
        ...object2,
        bytes: object2.bytes.slice(),
        meta: cloneOwnedRecord(object2.meta)
      } : void 0;
    },
    getObjects(ids) {
      const result = [];
      for (const id of ids) {
        const object2 = objects.get(id);
        if (object2)
          result.push({
            ...object2,
            bytes: object2.bytes.slice(),
            meta: cloneOwnedRecord(object2.meta)
          });
      }
      return result;
    },
    getQueryIndex() {
      return queryIndexFromKnowledgeImageV5(verified);
    },
    materialize() {
      return mountKnowledgeImageV5(ownedBytes);
    }
  };
}
function cloneKnowledgeCommit(commit) {
  return {
    ...commit,
    parents: [...commit.parents],
    views: cloneOwnedRecord(commit.views)
  };
}
function cloneOwnedRecord(record2) {
  return cloneOwnedValue(record2);
}
function cloneOwnedValue(value) {
  if (value instanceof Uint8Array)
    return value.slice();
  if (Array.isArray(value))
    return value.map((entry) => cloneOwnedValue(entry));
  if (value && typeof value === "object") {
    const copy = {};
    for (const [key4, entry] of Object.entries(value)) {
      Object.defineProperty(copy, key4, {
        configurable: true,
        enumerable: true,
        value: cloneOwnedValue(entry),
        writable: true
      });
    }
    return copy;
  }
  return value;
}
function inspectKnowledgeImageV5(input) {
  const parsed = parseKnowledgeImage(asBytes(input));
  return {
    valid: true,
    stateRoot: parsed.stateRoot,
    commitDigest: parsed.commitDigest,
    activeSuperblock: parsed.activeSuperblock,
    segments: parsed.segments
  };
}
function verifyKnowledgeImageV5(input) {
  return inspectKnowledgeImageV5(input);
}
function parseKnowledgeImage(bytes) {
  if (bytes.length < KNOWLEDGE_IMAGE_V5_HEADER_SIZE + KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE * 2)
    throw new Error("Invalid V5 image: truncated header.");
  if (getTextDecoder().decode(bytes.slice(0, 8)) !== KNOWLEDGE_IMAGE_V5_MAGIC)
    throw new Error("Invalid V5 image magic.");
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (header.getUint16(8, true) !== KNOWLEDGE_IMAGE_V5_VERSION || header.getUint16(12, true) !== KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE)
    throw new Error("Unsupported V5 image header.");
  const candidates2 = ["A", "B"].map((slot, i2) => readSuperblock(bytes, KNOWLEDGE_IMAGE_V5_HEADER_SIZE + i2 * KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE, slot)).filter((x2) => x2 !== void 0);
  if (!candidates2.length)
    throw new Error("No valid V5 superblock.");
  const segments = [];
  let offset2 = KNOWLEDGE_IMAGE_V5_HEADER_SIZE + KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE * 2;
  const seen = /* @__PURE__ */ new Set();
  while (offset2 < bytes.length) {
    if (segments.length >= MAX_SEGMENTS)
      throw new Error("V5 image exceeds the segment limit.");
    if (bytes.length - offset2 < KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE)
      throw new Error("Invalid V5 segment header bounds.");
    const segment2 = readSegmentHeader(bytes, offset2);
    if (![OBJECT_SEGMENT, EVENT_SEGMENT, COMMIT_SEGMENT].includes(segment2.kind) && segment2.kind < OPTIONAL_SEGMENT_MIN)
      throw new Error(`Unknown non-optional V5 segment: ${segment2.kind}.`);
    if (segment2.kind <= COMMIT_SEGMENT && segment2.schema !== 1)
      throw new Error(`Unsupported required V5 segment schema: ${segment2.kind}/${segment2.schema}.`);
    if (seen.has(segment2.kind) && segment2.kind < OPTIONAL_SEGMENT_MIN)
      throw new Error(`Duplicate required V5 segment: ${segment2.kind}.`);
    seen.add(segment2.kind);
    segments.push(segment2);
    offset2 += segment2.length;
  }
  if (offset2 !== bytes.length)
    throw new Error("Invalid V5 segment alignment.");
  const commitSegment = segments.find((segment2) => segment2.kind === COMMIT_SEGMENT);
  const objectSegment = segments.find((segment2) => segment2.kind === OBJECT_SEGMENT);
  const eventSegment = segments.find((segment2) => segment2.kind === EVENT_SEGMENT);
  if (!commitSegment || !objectSegment || !eventSegment)
    throw new Error("V5 image is missing a required segment.");
  const commitPayload = readLogicalSegmentPayload(bytes, commitSegment);
  const commit = decodeCommit(commitPayload);
  const commitDigest = digestDomain("commit", commitPayload);
  const state = digestDomain("state", digestBytes(commitDigest));
  candidates2.sort((a, b2) => Number(b2.generation - a.generation));
  const active = candidates2.find((candidate) => candidate.commitOffset === commitSegment.offset && candidate.commitLength === commitSegment.length && candidate.commitDigest === commitDigest && candidate.stateRoot === state);
  if (!active)
    throw new Error("No V5 superblock points to a valid commit.");
  if (active.commitDigest !== commitDigest || active.stateRoot !== state)
    throw new Error("V5 commit/state root mismatch.");
  if (commit.objectSegmentDigest !== objectSegment.digest || commit.eventSegmentDigest !== eventSegment.digest)
    throw new Error("V5 commit segment digest mismatch.");
  const objects = decodeObjects(readLogicalSegmentPayload(bytes, objectSegment));
  const events = decodeEvents(readLogicalSegmentPayload(bytes, eventSegment));
  if (digestDomain("object-root", canonicalCbor(objects.map((object2) => object2.id))) !== commit.objectRoot)
    throw new Error("V5 object root mismatch.");
  if (digestDomain("event-root", canonicalCbor(events.map((event) => event.id))) !== commit.eventRoot)
    throw new Error("V5 event root mismatch.");
  return {
    stateRoot: state,
    commitDigest,
    commit,
    objects,
    events,
    segments,
    activeSuperblock: active.slot
  };
}
function readSuperblock(bytes, offset2, slot) {
  const raw = bytes.slice(offset2, offset2 + KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE);
  if (raw.length !== KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE || getTextDecoder().decode(raw.slice(0, 8)) !== SUPERBLOCK_MAGIC)
    return void 0;
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const generation = view.getBigUint64(8, true);
  const commitOffset = Number(view.getBigUint64(16, true));
  const commitLength = Number(view.getBigUint64(24, true));
  if (!Number.isSafeInteger(commitOffset) || !Number.isSafeInteger(commitLength) || commitLength < KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE || commitOffset + commitLength > bytes.length)
    return void 0;
  const commitDigest = bytesToDigest(raw.slice(32, 64));
  const stateRoot2 = bytesToDigest(raw.slice(64, 96));
  if (bytesToDigest(raw.slice(96, 128)) !== digestDomain("superblock", raw.slice(0, 96)))
    return void 0;
  return {
    slot,
    generation,
    commitOffset,
    commitLength,
    commitDigest,
    stateRoot: stateRoot2
  };
}
function readSegmentHeader(bytes, offset2) {
  const raw = bytes.slice(offset2, offset2 + KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE);
  if (getTextDecoder().decode(raw.slice(0, 4)) !== SEGMENT_MAGIC)
    throw new Error("Invalid V5 segment magic.");
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const kind3 = view.getUint8(4);
  const schema2 = view.getUint8(5);
  const flags = view.getUint16(6, true);
  const payloadLength = Number(view.getBigUint64(8, true));
  if (!Number.isSafeInteger(payloadLength) || payloadLength > MAX_SEGMENT_SIZE || offset2 + KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE + payloadLength > bytes.length)
    throw new Error("Invalid V5 segment length.");
  const length = KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE + payloadLength;
  const payload = bytes.slice(offset2 + KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE, offset2 + length);
  const digest3 = bytesToDigest(raw.slice(16, 48));
  if (flags === 0) {
    if (digest3 !== digestDomain("segment", payload))
      throw new Error(`V5 segment digest mismatch: ${kind3}.`);
  } else {
    if (flags !== V5_SEGMENT_FLAG_VQF1 || ![OBJECT_SEGMENT, EVENT_SEGMENT].includes(kind3) || schema2 !== 1) {
      throw new Error(`Unsupported V5 segment encoding: ${kind3}/${flags}.`);
    }
    const codecKind = kind3 === OBJECT_SEGMENT ? VQF_OBJECT_CODEC_KIND : VQF_EVENT_CODEC_KIND;
    const logicalPayload = decodeVqfEnvelope(payload, codecKind).logicalPayload;
    if (digest3 !== digestDomain("segment", logicalPayload))
      throw new Error(`V5 segment logical digest mismatch: ${kind3}.`);
  }
  return { kind: kind3, schema: schema2, flags, offset: offset2, length, payloadLength, digest: digest3 };
}
function readLogicalSegmentPayload(bytes, segment2) {
  const payload = bytes.slice(segment2.offset + KNOWLEDGE_IMAGE_V5_SEGMENT_HEADER_SIZE, segment2.offset + segment2.length);
  if (segment2.flags === 0)
    return payload;
  const codecKind = segment2.kind === OBJECT_SEGMENT ? VQF_OBJECT_CODEC_KIND : VQF_EVENT_CODEC_KIND;
  return decodeVqfEnvelope(payload, codecKind).logicalPayload;
}
function decodeObjects(payload) {
  const value = decodeCbor(payload);
  if (!Array.isArray(value))
    throw new Error("Invalid V5 object segment.");
  return value.map((entry) => {
    const object2 = asRecord5(entry);
    const id = asString(object2.id);
    const kind3 = asString(object2.kind);
    const bytes = asBytesValue(object2.bytes);
    const meta = asRecord5(object2.meta);
    if (digestDomain("object", canonicalCbor({ kind: kind3, bytes, meta })) !== id)
      throw new Error("V5 object identity mismatch.");
    return { id, kind: kind3, bytes, meta };
  });
}
function decodeEvents(payload) {
  const value = decodeCbor(payload);
  if (!Array.isArray(value))
    throw new Error("Invalid V5 event segment.");
  return value.map((entry) => {
    const event = asRecord5(entry);
    const id = asDigest4(event.id);
    const normalized = {
      version: asNumber2(event.version),
      transactionId: asDigest4(event.transactionId),
      parents: asDigestArray(event.parents),
      actor: asString(event.actor),
      actorCounter: asNumber2(event.actorCounter),
      kind: asString(event.kind),
      target: asDigest4(event.target),
      payload: asDigest4(event.payload),
      provenance: asRecord5(event.provenance)
    };
    if (normalized.version !== 1 || normalized.actor.length === 0 || normalized.actorCounter < 1 || digestDomain("event", canonicalCbor({ ...normalized })) !== id)
      throw new Error("V5 event identity mismatch.");
    return { ...normalized, version: 1, id };
  });
}
function decodeCommit(payload) {
  const value = asRecord5(decodeCbor(payload));
  const commit = {
    version: asNumber2(value.version),
    parents: asDigestArray(value.parents),
    transactionRoot: asDigest4(value.transactionRoot),
    objectRoot: asDigest4(value.objectRoot),
    eventRoot: asDigest4(value.eventRoot),
    views: asDigestRecord(value.views),
    schemaRoot: asDigest4(value.schemaRoot),
    policyRoot: asDigest4(value.policyRoot),
    runtimeContract: asDigest4(value.runtimeContract),
    sequence: asNumber2(value.sequence),
    actor: asString(value.actor),
    objectSegmentDigest: asDigest4(value.objectSegmentDigest),
    eventSegmentDigest: asDigest4(value.eventSegmentDigest)
  };
  if (commit.version !== 1 || commit.sequence < 1 || commit.actor.length === 0 || new Set(commit.parents).size !== commit.parents.length)
    throw new Error("Malformed V5 commit.");
  return { ...commit, version: 1 };
}
function asRecord5(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value instanceof Uint8Array)
    throw new Error("Expected V5 CBOR map.");
  return value;
}
function asString(value) {
  if (typeof value !== "string")
    throw new Error("Expected V5 text value.");
  return value;
}
function asNumber2(value) {
  if (typeof value !== "number" && typeof value !== "bigint")
    throw new Error("Expected V5 integer value.");
  const n2 = Number(value);
  if (!Number.isSafeInteger(n2))
    throw new Error("V5 integer exceeds safe range.");
  return n2;
}
function asBytesValue(value) {
  if (!(value instanceof Uint8Array))
    throw new Error("Expected V5 byte string.");
  return value;
}
function asDigest4(value) {
  const digest3 = asString(value);
  digestBytes(digest3);
  return digest3;
}
function asDigestArray(value) {
  if (!Array.isArray(value))
    throw new Error("Expected V5 digest array.");
  return value.map((item) => asDigest4(item));
}
function asDigestRecord(value) {
  const record2 = asRecord5(value ?? null);
  return Object.fromEntries(Object.entries(record2).map(([key4, item]) => [key4, asDigest4(item)]));
}
function asBytes(input) {
  return input instanceof Uint8Array ? input : new Uint8Array(input);
}
var KNOWLEDGE_IMAGE_V5_MAGIC, KNOWLEDGE_IMAGE_V5_VERSION, KNOWLEDGE_IMAGE_V5_HEADER_SIZE, KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE, V5_SEGMENT_FLAG_VQF1, SUPERBLOCK_MAGIC, SEGMENT_MAGIC, OBJECT_SEGMENT, EVENT_SEGMENT, COMMIT_SEGMENT, OPTIONAL_SEGMENT_MIN, MAX_SEGMENT_SIZE, MAX_SEGMENTS;
var init_knowledge_image_v5 = __esm({
  "knolo/node_modules/@knolo/core/dist/knowledge_image_v5.js"() {
    init_cbor();
    init_utf8();
    init_envelope();
    init_knowledge_image_format();
    init_knowledge_query_index_logic();
    KNOWLEDGE_IMAGE_V5_MAGIC = "KNLOV5\0\0";
    KNOWLEDGE_IMAGE_V5_VERSION = 5;
    KNOWLEDGE_IMAGE_V5_HEADER_SIZE = 16;
    KNOWLEDGE_IMAGE_V5_SUPERBLOCK_SIZE = 128;
    V5_SEGMENT_FLAG_VQF1 = 1;
    SUPERBLOCK_MAGIC = "KNLOSB1\0";
    SEGMENT_MAGIC = "KSEG";
    OBJECT_SEGMENT = 1;
    EVENT_SEGMENT = 2;
    COMMIT_SEGMENT = 3;
    OPTIONAL_SEGMENT_MIN = 128;
    MAX_SEGMENT_SIZE = 512 * 1024 * 1024;
    MAX_SEGMENTS = 1024;
  }
});

// knolo/node_modules/@knolo/core/dist/knowledge_query_index_v5.js
function verifyKnowledgeQueryIndexV52(input, index) {
  verifyKnowledgeQueryIndexV5(asImage(input), index);
}
function asImage(input) {
  return isImage(input) ? input : mountKnowledgeImageV5(input);
}
function isImage(input) {
  return typeof input === "object" && input !== null && "stateRoot" in input && "objects" in input;
}
var init_knowledge_query_index_v5 = __esm({
  "knolo/node_modules/@knolo/core/dist/knowledge_query_index_v5.js"() {
    init_knowledge_image_v5();
    init_knowledge_query_index_logic();
  }
});

// knolo/node_modules/@knolo/core/dist/knowledge_query_v5.js
function parseKnowledgeQueryV5(expression) {
  if (typeof expression !== "string" || !expression.trim())
    throw new Error("V5 EQL query must be a non-empty string.");
  const tokens = lex(expression);
  let cursor = 0;
  expectWord(tokens, cursor++, "FROM");
  const kindToken = tokens[cursor++];
  if (!kindToken || kindToken.type !== "word")
    throw new Error("V5 EQL FROM requires an object kind or *.");
  const kind3 = kindToken.value === "*" ? null : normalizeQueryText(kindToken.value);
  if (kind3 !== null && !kind3)
    throw new Error("V5 EQL object kind cannot be empty.");
  const filters = [];
  const joins = [];
  while (isWord(tokens[cursor], "JOIN")) {
    cursor++;
    const joinKindToken = tokens[cursor++];
    if (!joinKindToken || joinKindToken.type !== "word")
      throw new Error("V5 EQL JOIN requires an object kind or *.");
    const joinKind = joinKindToken.value === "*" ? null : normalizeQueryText(joinKindToken.value);
    if (joinKind !== null && !joinKind)
      throw new Error("V5 EQL JOIN object kind cannot be empty.");
    if (!isWord(tokens[cursor], "ON"))
      throw new Error("V5 EQL JOIN requires ON.");
    cursor++;
    const leftField = tokens[cursor++];
    if (!leftField || leftField.type !== "word" || !isSupportedField(leftField.value))
      throw new Error(`Unsupported V5 EQL join field: ${leftField?.value ?? ""}.`);
    const operator = tokens[cursor++];
    if (!operator || operator.type !== "equals")
      throw new Error("V5 EQL JOIN currently supports only equality (=).");
    const rightField = tokens[cursor++];
    if (!rightField || rightField.type !== "word" || !isSupportedField(rightField.value))
      throw new Error(`Unsupported V5 EQL join field: ${rightField?.value ?? ""}.`);
    joins.push({
      kind: joinKind,
      leftField: normalizeField(leftField.value),
      rightField: normalizeField(rightField.value)
    });
    if (joins.length > 4)
      throw new Error("V5 EQL JOIN is limited to 4 clauses.");
  }
  if (isWord(tokens[cursor], "WHERE")) {
    cursor++;
    while (true) {
      const field = tokens[cursor++];
      if (!field || field.type !== "word" || !isSupportedField(field.value))
        throw new Error(`Unsupported V5 EQL field: ${field?.value ?? ""}.`);
      const operator = tokens[cursor++];
      if (!operator || operator.type !== "equals")
        throw new Error("V5 EQL WHERE currently supports only equality (=).");
      filters.push({
        field: normalizeField(field.value),
        op: "=",
        value: parseLiteral(tokens[cursor++])
      });
      if (isWord(tokens[cursor], "AND")) {
        cursor++;
        continue;
      }
      break;
    }
  }
  let search = null;
  if (isWord(tokens[cursor], "SEARCH")) {
    cursor++;
    const token = tokens[cursor++];
    if (!token || token.type !== "string")
      throw new Error("V5 EQL SEARCH requires a quoted string.");
    search = normalizeQueryText(token.value);
    if (!search)
      throw new Error("V5 EQL SEARCH cannot be empty.");
  }
  let orderBy;
  if (isWord(tokens[cursor], "ORDER")) {
    cursor++;
    if (!isWord(tokens[cursor], "BY"))
      throw new Error("V5 EQL ORDER requires BY.");
    cursor++;
    const field = tokens[cursor++];
    if (!field || field.type !== "word" || !isSupportedField(field.value))
      throw new Error(`Unsupported V5 EQL order field: ${field?.value ?? ""}.`);
    let direction = "asc";
    if (isWord(tokens[cursor], "ASC") || isWord(tokens[cursor], "DESC"))
      direction = tokens[cursor++].value.toLowerCase();
    orderBy = { field: normalizeField(field.value), direction };
  }
  let limit = DEFAULT_LIMIT;
  if (isWord(tokens[cursor], "LIMIT")) {
    cursor++;
    const token = tokens[cursor++];
    if (!token || token.type !== "word" || !/^\d+$/.test(token.value))
      throw new Error("V5 EQL LIMIT requires a positive integer.");
    limit = Number(token.value);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_LIMIT)
      throw new Error(`V5 EQL LIMIT must be between 1 and ${MAX_LIMIT}.`);
  }
  if (cursor !== tokens.length)
    throw new Error(`Unexpected V5 EQL token: ${tokens[cursor]?.value ?? ""}.`);
  filters.sort((left, right) => compareUtf8Text(left.field, right.field) || compareUtf8Text(scalarKey2(left.value), scalarKey2(right.value)));
  return {
    version: 1,
    source: "knowledge-image-v5",
    kind: kind3,
    filters,
    search,
    limit,
    ...orderBy ? { orderBy } : {},
    ...joins.length ? { joins } : {}
  };
}
function queryKnowledgeImageV5(input, expression, index) {
  const image = isKnowledgeImage(input) ? mountKnowledgeImageV5(input.bytes) : mountKnowledgeImageV5(input);
  const plan = typeof expression === "string" ? parseKnowledgeQueryV5(expression) : expression;
  assertExecutablePlan(plan);
  if (index)
    verifyKnowledgeQueryIndexV52(image, index);
  const candidates2 = index ? candidateObjectIdsForKnowledgeQueryIndexV1(index, plan) : void 0;
  const planRoot = digestDomain("query-plan", canonicalCbor(plan));
  const rankByRelevance = plan.textQuery?.rank === "relevance";
  const matched = image.objects.filter((object2) => candidates2 === void 0 || candidates2.has(object2.id)).filter((object2) => matchesPlan(object2, plan)).map((object2) => ({
    object: object2,
    joinedObjectIds: resolveJoins(image.objects, object2, plan.joins ?? []),
    score: rankByRelevance && plan.textQuery ? relevanceScore(object2, plan.textQuery.terms) : void 0
  })).filter((entry) => entry.joinedObjectIds !== void 0).sort((left, right) => compareRanked(left, right, plan)).slice(0, plan.limit).map(({ object: object2, joinedObjectIds }) => (joinedObjectIds ?? []).length ? {
    objectId: object2.id,
    kind: object2.kind,
    joinedObjectIds: joinedObjectIds ?? []
  } : { objectId: object2.id, kind: object2.kind });
  const hits = matched;
  const resultBody = {
    stateRoot: image.stateRoot,
    planRoot,
    objectIds: hits.map((hit) => hit.objectId)
  };
  if (plan.joins?.length)
    resultBody.joinedObjectIds = hits.map((hit) => hit.joinedObjectIds ?? []);
  const resultRoot = digestDomain("query-result", canonicalCbor({
    ...resultBody
  }));
  return {
    version: 1,
    stateRoot: image.stateRoot,
    plan,
    planRoot,
    hits,
    resultRoot
  };
}
function verifyKnowledgeQueryResultV5(input, result) {
  const image = isKnowledgeImage(input) ? mountKnowledgeImageV5(input.bytes) : mountKnowledgeImageV5(input);
  if (!result || result.version !== 1 || result.stateRoot !== image.stateRoot)
    throw new Error("V5 query result state root mismatch.");
  const expected = queryKnowledgeImageV5(image, result.plan);
  if (expected.planRoot !== result.planRoot || expected.resultRoot !== result.resultRoot || JSON.stringify(expected.hits) !== JSON.stringify(result.hits)) {
    throw new Error("V5 query result root mismatch.");
  }
}
function lex(expression) {
  const tokens = [];
  let cursor = 0;
  while (cursor < expression.length) {
    while (/\s/u.test(expression[cursor] ?? ""))
      cursor++;
    if (cursor >= expression.length)
      break;
    if (expression[cursor] === "=") {
      tokens.push({ type: "equals", value: "=" });
      cursor++;
      continue;
    }
    if (expression[cursor] === '"') {
      cursor++;
      let value2 = "";
      let closed = false;
      while (cursor < expression.length) {
        const char = expression[cursor++];
        if (char === '"') {
          closed = true;
          break;
        }
        if (char === "\\") {
          const escaped = expression[cursor++];
          if (escaped !== '"' && escaped !== "\\")
            throw new Error("V5 EQL only supports escaped quotes and backslashes.");
          value2 += escaped;
        } else {
          value2 += char;
        }
      }
      if (!closed)
        throw new Error("Unterminated V5 EQL string literal.");
      tokens.push({ type: "string", value: value2 });
      continue;
    }
    const start = cursor;
    while (cursor < expression.length && !/\s/u.test(expression[cursor] ?? "") && expression[cursor] !== "=")
      cursor++;
    const value = expression.slice(start, cursor);
    if (!/^[A-Za-z0-9_.*-]+$/u.test(value))
      throw new Error(`Invalid V5 EQL token: ${value}.`);
    tokens.push({ type: "word", value });
  }
  return tokens;
}
function expectWord(tokens, index, expected) {
  if (!isWord(tokens[index], expected))
    throw new Error(`V5 EQL query must start with ${expected}.`);
}
function isWord(token, expected) {
  return token?.type === "word" && token.value.toUpperCase() === expected;
}
function parseLiteral(token) {
  if (!token)
    throw new Error("V5 EQL WHERE requires a literal.");
  if (token.type === "string")
    return normalizeQueryText(token.value);
  if (token.type !== "word")
    throw new Error("V5 EQL WHERE requires a scalar literal.");
  if (token.value === "true")
    return true;
  if (token.value === "false")
    return false;
  if (token.value === "null")
    return null;
  if (/^-?\d+$/u.test(token.value)) {
    const value = Number(token.value);
    if (Number.isSafeInteger(value))
      return value;
  }
  throw new Error(`Invalid V5 EQL literal: ${token.value}.`);
}
function isSupportedField(field) {
  return field.toLowerCase() === "id" || field.toLowerCase() === "kind" || /^meta\.[A-Za-z0-9_-]+$/u.test(field);
}
function normalizeField(field) {
  const lower = field.toLowerCase();
  return lower === "id" || lower === "kind" ? lower : `meta.${lower.slice(5)}`;
}
function normalizeQueryText(value) {
  return value.toLowerCase().replace(/\s+/gu, " ").trim();
}
function scalarKey2(value) {
  return value === null ? "null:" : `${typeof value}:${String(value)}`;
}
function compareUtf8Text(left, right) {
  const a = getTextEncoder().encode(left);
  const b2 = getTextEncoder().encode(right);
  for (let index = 0; index < Math.min(a.length, b2.length); index++)
    if (a[index] !== b2[index])
      return a[index] - b2[index];
  return a.length - b2.length;
}
function assertExecutablePlan(plan) {
  if (!plan || plan.version !== 1 || plan.source !== "knowledge-image-v5")
    throw new Error("Malformed V5 query plan.");
  if (plan.textQuery === void 0)
    return;
  if (plan.search !== null)
    throw new Error("V5 query plan cannot set search and textQuery together.");
  const textQuery = plan.textQuery;
  if (!textQuery || textQuery.mode !== "all" && textQuery.mode !== "any" && textQuery.mode !== "partial" || textQuery.rank !== "id" && textQuery.rank !== "relevance" || !Array.isArray(textQuery.terms)) {
    throw new Error("Malformed V5 text query.");
  }
  for (const term of textQuery.terms) {
    if (!term || typeof term.text !== "string" || term.text.length === 0 || typeof term.phrase !== "boolean")
      throw new Error("Malformed V5 text query term.");
  }
}
function matchesPlan(object2, plan) {
  if (plan.kind !== null && object2.kind !== plan.kind)
    return false;
  for (const filter of plan.filters) {
    const actual = filter.field === "id" ? object2.id : filter.field === "kind" ? object2.kind : object2.meta[filter.field.slice(5)];
    if (!isScalar2(actual) || !sameScalar(actual, filter.value))
      return false;
  }
  if (plan.textQuery)
    return matchesTextQuery(object2, plan.textQuery);
  if (plan.search !== null) {
    const text = normalizeQueryText(getTextDecoder().decode(object2.bytes));
    if (!plan.search.split(" ").every((term) => text.includes(term)))
      return false;
  }
  return true;
}
function matchesTextQuery(object2, textQuery) {
  if (textQuery.terms.length === 0)
    return false;
  const matched = termHits(decodedLower(object2), textQuery.terms).matched;
  return textQuery.mode === "all" ? matched === textQuery.terms.length : matched > 0;
}
function relevanceScore(object2, terms) {
  const raw = decodedLower(object2);
  const lines = raw.split(/\r?\n/u);
  const title = `${pathSegment(object2).toLowerCase()}
${lines[0] ?? ""}`;
  return {
    matched: termHits(raw, terms).matched,
    title: termHits(title, terms).occurrences,
    body: termHits(lines.slice(1).join("\n"), terms).occurrences
  };
}
function compareRanked(left, right, plan) {
  if (plan.orderBy) {
    const comparison = compareScalars(queryField(left.object, plan.orderBy.field), queryField(right.object, plan.orderBy.field));
    if (comparison !== 0)
      return plan.orderBy.direction === "desc" ? -comparison : comparison;
  }
  if (plan.textQuery?.rank === "relevance" && left.score && right.score) {
    const byMatched = right.score.matched - left.score.matched;
    if (byMatched !== 0)
      return byMatched;
    const byTitle = right.score.title - left.score.title;
    if (byTitle !== 0)
      return byTitle;
    const byBody = right.score.body - left.score.body;
    if (byBody !== 0)
      return byBody;
  }
  return compareUtf8Text(left.object.id, right.object.id);
}
function decodedLower(object2) {
  return getTextDecoder().decode(object2.bytes).toLowerCase();
}
function pathSegment(object2) {
  const value = object2.meta.path;
  if (typeof value !== "string")
    return "";
  const parts = value.split(/[\\/]/u).filter((part) => part.length > 0);
  return parts[parts.length - 1] ?? "";
}
function termHits(text, terms) {
  let matched = 0;
  let occurrences = 0;
  for (const term of terms) {
    const count = wholeWordCount(text, term.text);
    if (count > 0)
      matched += 1;
    occurrences += count;
  }
  return { matched, occurrences };
}
function wholeWordCount(text, term) {
  const needle = normalizeQueryText(term);
  const haystack = normalizeQueryText(text);
  if (!needle)
    return 0;
  let count = 0;
  let from = 0;
  while (from <= haystack.length - needle.length) {
    const index = haystack.indexOf(needle, from);
    if (index < 0)
      break;
    const before = index === 0 ? "" : haystack[index - 1] ?? "";
    const afterIndex = index + needle.length;
    const after = afterIndex >= haystack.length ? "" : haystack[afterIndex] ?? "";
    if (!isLetter(before) && !isLetter(after))
      count += 1;
    from = index + 1;
  }
  return count;
}
function isLetter(char) {
  return char !== "" && new RegExp("\\p{L}", "u").test(char);
}
function resolveJoins(objects, source, joins) {
  if (!joins.length)
    return [];
  const joined = [];
  for (const join5 of joins) {
    const left = queryField(source, join5.leftField);
    const matches = objects.filter((candidate) => (join5.kind === null || candidate.kind === join5.kind) && isScalar2(left) && sameScalar(queryField(candidate, join5.rightField), left)).map((candidate) => candidate.id).sort(compareUtf8Text);
    if (!matches.length)
      return void 0;
    joined.push(...matches);
  }
  return [...new Set(joined)].sort(compareUtf8Text);
}
function queryField(object2, field) {
  return field === "id" ? object2.id : field === "kind" ? object2.kind : object2.meta[field.slice(5)];
}
function compareScalars(left, right) {
  const leftMissing = !isScalar2(left);
  const rightMissing = !isScalar2(right);
  if (leftMissing || rightMissing)
    return leftMissing === rightMissing ? 0 : leftMissing ? 1 : -1;
  if (left === right)
    return 0;
  if (typeof left === "number" && typeof right === "number")
    return left < right ? -1 : 1;
  if ((typeof left === "number" || typeof left === "bigint") && (typeof right === "number" || typeof right === "bigint")) {
    const leftInteger = typeof left === "bigint" ? left : BigInt(left);
    const rightInteger = typeof right === "bigint" ? right : BigInt(right);
    return leftInteger < rightInteger ? -1 : 1;
  }
  if (typeof left === "string" && typeof right === "string")
    return compareUtf8Text(normalizeQueryText(left), normalizeQueryText(right));
  if (typeof left === "boolean" && typeof right === "boolean")
    return left ? 1 : -1;
  return scalarKey2(left).localeCompare(scalarKey2(right));
}
function isScalar2(value) {
  return value === null || typeof value === "boolean" || typeof value === "number" || typeof value === "string" || typeof value === "bigint";
}
function sameScalar(actual, expected) {
  if (typeof actual === "bigint" && typeof expected === "number")
    return Number.isSafeInteger(expected) && actual === BigInt(expected);
  if (typeof actual === "string" && typeof expected === "string")
    return normalizeQueryText(actual) === expected;
  return actual === expected || typeof actual === "number" && typeof expected === "number" && Object.is(actual, expected);
}
function isKnowledgeImage(input) {
  return typeof input === "object" && input !== null && "stateRoot" in input && "objects" in input;
}
var DEFAULT_LIMIT, MAX_LIMIT;
var init_knowledge_query_v5 = __esm({
  "knolo/node_modules/@knolo/core/dist/knowledge_query_v5.js"() {
    init_knowledge_image_v5();
    init_utf8();
    init_knowledge_query_index_v5();
    DEFAULT_LIMIT = 100;
    MAX_LIMIT = 1e3;
  }
});

// knolo/node_modules/@knolo/core/dist/knowledge_policy_v5.js
function evaluateKnowledgeQueryPolicyV5(input, queryResult, policy, principal, action = "query") {
  const image = isKnowledgeImage2(input) ? input : mountKnowledgeImageV5(input);
  if (!principal || typeof principal !== "string")
    throw new Error("V5 authorization principal must be non-empty.");
  if (action !== "query" && action !== "read")
    throw new Error("Unsupported V5 authorization action.");
  verifyKnowledgeQueryResultV5(image, queryResult);
  const policyRoot = knowledgePolicyRootV5(policy);
  if (policyRoot !== image.commit.policyRoot)
    throw new Error("V5 policy root does not match the committed image.");
  const allowedHits = [];
  const deniedHits = [];
  for (const hit of queryResult.hits) {
    if (authorizeHit(hit, policy, principal, action))
      allowedHits.push(hit);
    else
      deniedHits.push(hit);
  }
  const decision = deniedHits.length === 0 ? "allow" : allowedHits.length === 0 ? "deny" : "partial";
  const authorizationRoot = digestDomain("authorization", canonicalCbor({
    action,
    allowedObjectIds: allowedHits.map((hit) => hit.objectId),
    decision,
    deniedObjectIds: deniedHits.map((hit) => hit.objectId),
    planRoot: queryResult.planRoot,
    policyRoot,
    principal,
    stateRoot: image.stateRoot
  }));
  return { version: 1, stateRoot: image.stateRoot, policyRoot, planRoot: queryResult.planRoot, principal, action, decision, allowedHits, deniedHits, authorizationRoot };
}
function authorizeHit(hit, policy, principal, action) {
  const matches = (policy.rules ?? []).filter((rule) => rule.action === action && (rule.principal === void 0 || rule.principal === principal) && (rule.kind === void 0 || rule.kind.toLowerCase() === hit.kind));
  if (matches.some((rule) => rule.effect === "deny"))
    return false;
  if (matches.some((rule) => rule.effect === "allow"))
    return true;
  return policy.default === "allow";
}
function isKnowledgeImage2(input) {
  return typeof input === "object" && input !== null && "stateRoot" in input && "objects" in input;
}
var init_knowledge_policy_v5 = __esm({
  "knolo/node_modules/@knolo/core/dist/knowledge_policy_v5.js"() {
    init_knowledge_image_v5();
    init_knowledge_query_v5();
  }
});

// knolo/node_modules/@knolo/core/dist/receipt_bundle.js
function verifyKnoloReceiptBundleV1(bundle, image) {
  const parsed = parseBundle(bundle);
  const bytes = asBytes2(image);
  const byteSha256 = sha256Hex(bytes);
  if (byteSha256 !== parsed.pack.byteSha256 || byteSha256 !== parsed.receiptByteSha256) {
    throw new Error("Receipt bundle pack byte digest mismatch.");
  }
  verifyKnowledgeImageV5(bytes);
  const mounted = mountKnowledgeImageV5(bytes);
  if (mounted.stateRoot !== parsed.pack.stateRoot || mounted.stateRoot !== parsed.receiptStateRoot) {
    throw new Error("Receipt bundle state root mismatch.");
  }
  if (knowledgePolicyRootV5(parsed.policy) !== mounted.commit.policyRoot) {
    throw new Error("Receipt bundle policy root mismatch.");
  }
  if (parsed.type === OPENCLAW_KNOLO_QUERY_RECEIPT_VERSION) {
    return verifyQuery(parsed, mounted);
  }
  return verifyEvidence(parsed, mounted);
}
function verifyQuery(bundle, image) {
  const receipt = bundle.receipt;
  requireFields(receipt, ["query", "queryResult", "authorization", "returned"], "Query receipt");
  if (bundle.redactedCaller) {
    rejectFields(receipt, ["caller", "recordDigest"], "Redacted query receipt");
    rejectUnknown(receipt, QUERY_FIELDS, "Redacted query receipt");
  } else {
    requireFields(receipt, ["caller", "recordDigest"], "Query receipt");
    const digest3 = stringField(receipt, "recordDigest", "Query receipt");
    if (!STATE_ROOT.test(digest3) || digest3 !== queryRecordDigest(receipt)) {
      throw new Error("Receipt bundle record digest mismatch.");
    }
    parseCaller(receipt.caller);
  }
  const query = stringField(receipt, "query", "Query receipt");
  if (!query)
    throw new Error("Query receipt is missing the query text.");
  const queryResult = receipt.queryResult;
  const authorization = receipt.authorization;
  try {
    verifyKnowledgeQueryResultV5(image, queryResult);
  } catch (error) {
    throw new Error(`Receipt bundle query result mismatch: ${messageOf(error)}`);
  }
  let expected;
  try {
    expected = evaluateKnowledgeQueryPolicyV5(image, queryResult, bundle.policy, bundle.principal, "query");
  } catch (error) {
    throw new Error(`Receipt bundle authorization mismatch: ${messageOf(error)}`);
  }
  if (JSON.stringify(expected) !== JSON.stringify(authorization)) {
    throw new Error("Receipt bundle authorization mismatch.");
  }
  checkQueryExtras(receipt, image, expected);
  return {
    ok: true,
    version: KNOLO_RECEIPT_BUNDLE_VERSION,
    type: OPENCLAW_KNOLO_QUERY_RECEIPT_VERSION,
    receiptId: stringField(receipt, "receiptId", "Query receipt"),
    byteSha256: bundle.pack.byteSha256,
    stateRoot: image.stateRoot,
    principal: bundle.principal,
    redactedCaller: bundle.redactedCaller,
    integrity: "record-and-replay",
    decision: expected.decision
  };
}
function verifyEvidence(bundle, image) {
  const receipt = bundle.receipt;
  requireFields(receipt, ["tool", "graphSha256", "outcome"], "Evidence receipt");
  if (bundle.redactedCaller) {
    rejectFields(receipt, ["caller", "recordDigest"], "Redacted evidence receipt");
    rejectUnknown(receipt, EVIDENCE_FIELDS, "Redacted evidence receipt");
    rejectUnknown(record(receipt.outcome, "Evidence outcome"), ["status", "ok", "code", "roots"], "Redacted evidence outcome");
  } else {
    requireFields(receipt, ["caller", "recordDigest"], "Evidence receipt");
    const digest3 = stringField(receipt, "recordDigest", "Evidence receipt");
    if (!HEX_64.test(digest3) || digest3 !== evidenceRecordDigest(receipt)) {
      throw new Error("Receipt bundle record digest mismatch.");
    }
    parseCaller(receipt.caller);
  }
  const tool = stringField(receipt, "tool", "Evidence receipt");
  if (!EVIDENCE_TOOLS.has(tool)) {
    throw new Error("Evidence receipt tool is not a Knolo evidence tool.");
  }
  if (!(receipt.graphSha256 === null || HEX_64.test(String(receipt.graphSha256)))) {
    throw new Error("Evidence receipt graph digest is invalid.");
  }
  parseOutcome(receipt.outcome);
  return {
    ok: true,
    version: KNOLO_RECEIPT_BUNDLE_VERSION,
    type: KNOLO_MCP_EVIDENCE_RECEIPT_VERSION,
    receiptId: stringField(receipt, "receiptId", "Evidence receipt"),
    byteSha256: bundle.pack.byteSha256,
    stateRoot: image.stateRoot,
    principal: bundle.principal,
    redactedCaller: bundle.redactedCaller,
    integrity: "record-and-pins",
    tool,
    toolReplayed: false
  };
}
function parseBundle(value) {
  const bundle = record(value, "Receipt bundle");
  rejectUnknown(bundle, ["version", "type", "pack", "principal", "policy", "redacted", "receipt"], "Receipt bundle");
  if (bundle.version !== KNOLO_RECEIPT_BUNDLE_VERSION) {
    throw new Error("Unsupported receipt bundle.");
  }
  if (bundle.type !== OPENCLAW_KNOLO_QUERY_RECEIPT_VERSION && bundle.type !== KNOLO_MCP_EVIDENCE_RECEIPT_VERSION) {
    throw new Error("Unsupported receipt bundle type.");
  }
  const pack = record(bundle.pack, "Receipt bundle pack");
  rejectUnknown(pack, ["byteSha256", "stateRoot", "reference"], "Receipt bundle pack");
  const byteSha256 = stringField(pack, "byteSha256", "Receipt bundle pack");
  const stateRoot2 = stringField(pack, "stateRoot", "Receipt bundle pack");
  if (!HEX_64.test(byteSha256) || !STATE_ROOT.test(stateRoot2)) {
    throw new Error("Receipt bundle pack pin is invalid.");
  }
  if (pack.reference !== void 0) {
    const reference = stringField(pack, "reference", "Receipt bundle pack");
    if (!PACK_REF.test(reference)) {
      throw new Error("Receipt bundle pack reference is invalid.");
    }
  }
  const principal = stringField(bundle, "principal", "Receipt bundle");
  if (!principal)
    throw new Error("Receipt bundle principal is empty.");
  const policy = bundle.policy;
  try {
    knowledgePolicyRootV5(policy);
  } catch (error) {
    throw new Error(`Receipt bundle policy is invalid: ${messageOf(error)}`);
  }
  const redactedCaller = parseRedacted(bundle.redacted);
  const receipt = record(bundle.receipt, "Receipt");
  const version2 = stringField(receipt, "version", "Receipt");
  if (version2 !== bundle.type) {
    throw new Error("Receipt version does not match the bundle type.");
  }
  const receiptId = stringField(receipt, "receiptId", "Receipt");
  const idPattern = bundle.type === OPENCLAW_KNOLO_QUERY_RECEIPT_VERSION ? QUERY_ID : EVIDENCE_ID;
  if (!idPattern.test(receiptId))
    throw new Error("Receipt id is invalid.");
  const createdAt = stringField(receipt, "createdAt", "Receipt");
  if (!createdAt)
    throw new Error("Receipt createdAt is empty.");
  const imageId = stringField(receipt, "imageId", "Receipt");
  if (!imageId)
    throw new Error("Receipt imageId is empty.");
  const receiptByteSha256 = stringField(receipt, "byteSha256", "Receipt");
  const receiptStateRoot = stringField(receipt, "stateRoot", "Receipt");
  if (!HEX_64.test(receiptByteSha256) || !STATE_ROOT.test(receiptStateRoot)) {
    throw new Error("Receipt image pin is invalid.");
  }
  if (receipt.match !== void 0 && !MATCHES.has(String(receipt.match))) {
    throw new Error("Query receipt match is invalid.");
  }
  return {
    type: bundle.type,
    pack,
    principal,
    policy,
    redactedCaller,
    receipt,
    receiptByteSha256,
    receiptStateRoot
  };
}
function parseRedacted(value) {
  if (value === null)
    return false;
  const redacted = record(value, "Receipt bundle redaction");
  rejectUnknown(redacted, ["caller"], "Receipt bundle redaction");
  if (redacted.caller !== true) {
    throw new Error("Receipt bundle redaction must name the caller.");
  }
  return true;
}
function checkQueryExtras(receipt, image, authorization) {
  if (receipt.hitCount !== void 0) {
    if (!Number.isSafeInteger(receipt.hitCount) || receipt.hitCount < 0 || receipt.hitCount !== authorization.allowedHits.length) {
      throw new Error("Receipt bundle hit count mismatch.");
    }
  }
  if (receipt.durationMs !== void 0 && (!Number.isSafeInteger(receipt.durationMs) || receipt.durationMs < 0)) {
    throw new Error("Receipt bundle duration is invalid.");
  }
  if (!Array.isArray(receipt.returned)) {
    throw new Error("Query receipt returned entries are invalid.");
  }
  for (const entry of receipt.returned) {
    const span = record(entry, "Query receipt span");
    const objectId = stringField(span, "objectId", "Query receipt span");
    const start = span.start;
    const end = span.end;
    if (!authorization.allowedHits.some((hit) => hit.objectId === objectId) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
      throw new Error("Receipt bundle returned an unauthorized object.");
    }
    const object2 = image.objects.find((candidate) => candidate.id === objectId);
    if (!object2 || start < 0 || end < start || end > object2.bytes.length) {
      throw new Error("Receipt bundle evidence range is invalid.");
    }
  }
}
function queryRecordDigest(receipt) {
  const body = { ...receipt };
  delete body.recordDigest;
  return digestDomain(QUERY_DIGEST_DOMAIN, canonicalCbor(body));
}
function evidenceRecordDigest(receipt) {
  const body = { ...receipt };
  delete body.recordDigest;
  return sha256Hex(getTextEncoder().encode(JSON.stringify(canonicalizeJson(body))));
}
function canonicalizeJson(value) {
  if (Array.isArray(value))
    return value.map(canonicalizeJson);
  if (value && typeof value === "object") {
    const source = value;
    const sorted = {};
    for (const key4 of Object.keys(source).sort()) {
      if (source[key4] !== void 0)
        sorted[key4] = canonicalizeJson(source[key4]);
    }
    return sorted;
  }
  return value;
}
function parseCaller(value) {
  const caller = record(value, "Receipt caller");
  const agentId = stringField(caller, "agentId", "Receipt caller");
  if (!agentId)
    throw new Error("Receipt caller agentId is empty.");
  for (const key4 of ["runId", "sessionId"]) {
    if (caller[key4] !== void 0 && typeof caller[key4] !== "string") {
      throw new Error(`Receipt caller ${key4} is invalid.`);
    }
  }
}
function parseOutcome(value) {
  const outcome = record(value, "Evidence outcome");
  if (outcome.status !== void 0 && typeof outcome.status !== "string") {
    throw new Error("Evidence outcome status is invalid.");
  }
  if (outcome.ok !== void 0 && typeof outcome.ok !== "boolean") {
    throw new Error("Evidence outcome ok is invalid.");
  }
  if (outcome.code !== void 0 && typeof outcome.code !== "string") {
    throw new Error("Evidence outcome code is invalid.");
  }
  if (outcome.roots !== void 0) {
    const roots = record(outcome.roots, "Evidence outcome roots");
    for (const root2 of Object.values(roots)) {
      if (typeof root2 !== "string") {
        throw new Error("Evidence outcome roots are invalid.");
      }
    }
  }
}
function requireFields(value, fields, label) {
  for (const field of fields) {
    if (value[field] === void 0)
      throw new Error(`${label} is missing ${field}.`);
  }
}
function rejectFields(value, fields, label) {
  for (const field of fields) {
    if (field in value)
      throw new Error(`${label} still contains ${field}.`);
  }
}
function rejectUnknown(value, allowed, label) {
  for (const key4 of Object.keys(value)) {
    if (!allowed.includes(key4))
      throw new Error(`${label} has unknown field ${key4}.`);
  }
}
function record(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  return value;
}
function stringField(value, key4, label) {
  if (typeof value[key4] !== "string")
    throw new Error(`${label} ${key4} must be a string.`);
  return value[key4];
}
function asBytes2(input) {
  if (input instanceof Uint8Array)
    return input;
  return new Uint8Array(input);
}
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
var KNOLO_RECEIPT_BUNDLE_VERSION, OPENCLAW_KNOLO_QUERY_RECEIPT_VERSION, KNOLO_MCP_EVIDENCE_RECEIPT_VERSION, QUERY_DIGEST_DOMAIN, HEX_64, STATE_ROOT, QUERY_ID, EVIDENCE_ID, PACK_REF, MATCHES, EVIDENCE_TOOLS, QUERY_FIELDS, EVIDENCE_FIELDS;
var init_receipt_bundle = __esm({
  "knolo/node_modules/@knolo/core/dist/receipt_bundle.js"() {
    init_cbor();
    init_knowledge_image_v5();
    init_knowledge_query_v5();
    init_knowledge_policy_v5();
    init_sha256();
    init_utf8();
    KNOLO_RECEIPT_BUNDLE_VERSION = "knolo-receipt-bundle-v1";
    OPENCLAW_KNOLO_QUERY_RECEIPT_VERSION = "openclaw-knolo-query-v1";
    KNOLO_MCP_EVIDENCE_RECEIPT_VERSION = "knolo-mcp-evidence-receipt-v1";
    QUERY_DIGEST_DOMAIN = "openclaw-query-receipt";
    HEX_64 = /^[a-f0-9]{64}$/;
    STATE_ROOT = /^sha256-[a-f0-9]{64}$/;
    QUERY_ID = /^qr_[a-f0-9]{24}$/;
    EVIDENCE_ID = /^er_[a-f0-9]{24}$/;
    PACK_REF = /^[a-z0-9-]+\/[a-z0-9-]+@[^@\s]+$/;
    MATCHES = /* @__PURE__ */ new Set(["all", "any", "partial", "none"]);
    EVIDENCE_TOOLS = /* @__PURE__ */ new Set([
      "knolo_kar_evaluate",
      "knolo_kar_verify",
      "knolo_cortex_verify",
      "knolo_kite_evaluate",
      "knolo_kite_verify"
    ]);
    QUERY_FIELDS = [
      "version",
      "receiptId",
      "recordDigest",
      "createdAt",
      "imageId",
      "byteSha256",
      "stateRoot",
      "caller",
      "query",
      "match",
      "hitCount",
      "durationMs",
      "queryResult",
      "authorization",
      "returned"
    ];
    EVIDENCE_FIELDS = [
      "version",
      "receiptId",
      "recordDigest",
      "createdAt",
      "imageId",
      "byteSha256",
      "stateRoot",
      "caller",
      "tool",
      "graphSha256",
      "outcome"
    ];
  }
});

// knolo/node_modules/@knolo/core/dist/memory/index.js
var init_memory = __esm({
  "knolo/node_modules/@knolo/core/dist/memory/index.js"() {
  }
});

// knolo/node_modules/@knolo/core/dist/index.js
var init_dist = __esm({
  "knolo/node_modules/@knolo/core/dist/index.js"() {
    init_knowledge_image_v5();
    init_receipt_bundle();
    init_memory();
  }
});

// knolo/replay.mjs
function replayPolicy(profile, dir, pin, source) {
  const image = (0, import_node_fs3.readFileSync)((0, import_node_path6.join)(dir, "rules.v5"));
  import_strict.default.deepEqual(JSON.parse((0, import_node_fs3.readFileSync)((0, import_node_path6.join)(dir, "pin.json"), "utf8")), pin, "Untrusted policy pin");
  import_strict.default.equal(
    (0, import_node_crypto7.createHash)("sha256").update(image).digest("hex"),
    pin.sha256,
    "Policy image differs from the trusted pin"
  );
  const bundle = JSON.parse((0, import_node_fs3.readFileSync)((0, import_node_path6.join)(dir, profile + ".json"), "utf8"));
  const report = verifyKnoloReceiptBundleV1(bundle, image);
  (0, import_strict.default)(
    report.ok && report.redactedCaller && report.integrity === "record-and-replay" && report.principal === "box:reader" && report.decision === "allow" && report.stateRoot === pin.stateRoot && report.byteSha256 === pin.sha256,
    "Expected an authorized, redacted query against the pinned rules"
  );
  const { receipt } = bundle;
  const query = profile + " candidate";
  import_strict.default.equal(receipt.query, query, "Receipt for a different policy profile");
  import_strict.default.equal(receipt.imageId, "skills");
  import_strict.default.equal(receipt.match, "all");
  import_strict.default.deepEqual(receipt.queryResult.plan.textQuery, {
    mode: "all",
    terms: query.split(" ").map((text2) => ({ text: text2, phrase: false })),
    rank: "relevance"
  }, "Query plan does not match profile");
  import_strict.default.equal(receipt.hitCount, 1);
  import_strict.default.equal(receipt.queryResult.hits.length, 1, "Policy must have exactly one result");
  const { objectId } = receipt.queryResult.hits[0];
  const chunk = openKnowledgeImageV5(image).getObject(objectId);
  (0, import_strict.default)(
    chunk?.kind === "chunk" && chunk.meta.path === source + "/" + profile + "/SKILL.md",
    "Policy did not resolve to the intended source"
  );
  import_strict.default.deepEqual(
    receipt.returned,
    [{ objectId, start: 0, end: chunk.bytes.length }],
    "Incomplete policy retrieval"
  );
  const text = new TextDecoder("utf-8", { fatal: true }).decode(chunk.bytes);
  const match = text.match(/\n```json\n([^\n]+)\n```$/);
  (0, import_strict.default)(match, "Missing policy object");
  return { rule: JSON.parse(match[1]), query, receiptId: report.receiptId, ...pin, objectId };
}
var import_strict, import_node_crypto7, import_node_fs3, import_node_path6;
var init_replay = __esm({
  "knolo/replay.mjs"() {
    import_strict = __toESM(require("node:assert/strict"), 1);
    import_node_crypto7 = require("node:crypto");
    import_node_fs3 = require("node:fs");
    import_node_path6 = require("node:path");
    init_dist();
  }
});

// knolo/runtime-policy.mjs
var runtime_policy_exports = {};
__export(runtime_policy_exports, {
  loadRuntimePolicy: () => loadRuntimePolicy
});
async function loadRuntimePolicy(profile, dir) {
  (0, import_strict2.default)(["smoke", "publish"].includes(profile), "Unknown ProofShip runtime policy profile");
  (0, import_strict2.default)(typeof dir === "string" && dir.trim(), "Runtime policy requires an evidence directory");
  const { rule, ...proof } = replayPolicy(profile, dir, PIN, "runtime-rules");
  const { ruleText, minCalls, minExpected, runs, perEntry, required } = rule;
  import_strict2.default.deepEqual(
    rule,
    { schema: "proofship-runtime-policy-v2", profile, ruleText, minCalls, minExpected, runs, perEntry, required },
    "Unexpected runtime rule"
  );
  (0, import_strict2.default)(typeof ruleText === "string" && ruleText.trim() && Number.isSafeInteger(minCalls) && minCalls > 0 && Number.isSafeInteger(minExpected) && minExpected >= 0 && [1, 2].includes(runs), "Malformed runtime rule");
  (0, import_strict2.default)(typeof perEntry === "boolean" && Array.isArray(required), "Missing behavior rules");
  const ids = /* @__PURE__ */ new Set();
  for (const { id, package: name, check } of required) {
    (0, import_strict2.default)(typeof id === "string" && id && !ids.has(id) && typeof name === "string" && name && ["require", "import"].includes(check.mode) && Array.isArray(check.args) && !Object.hasOwn(check, "source") && Object.hasOwn(check, "equals"), "Malformed behavior rule");
    ids.add(id);
  }
  return { profile, ...proof, ruleText, minCalls, minExpected, runs, perEntry, required };
}
var import_strict2, PIN;
var init_runtime_policy = __esm({
  "knolo/runtime-policy.mjs"() {
    import_strict2 = __toESM(require("node:assert/strict"), 1);
    init_replay();
    PIN = {
      sha256: "3dd216c939132bdeee4878874ab6a6e2c0bd3d44e0a2c6d2b8117658d41a18fc",
      stateRoot: "sha256-94fc008e399ce325ce68777acb99442da15b675002ca22560ce04c0a75759c01"
    };
  }
});

// src/math-reference.mjs
var import_node_util = require("node:util");
function prose(markdown) {
  const intro = [], rest = [];
  let section = false, fence, title;
  for (const raw of markdown.split(/\r\n?|\n/)) {
    const s2 = raw.trim().replace(/^> ?/, "").toLowerCase();
    if (fence) {
      if (s2.startsWith(fence) && /^(?:`+|~+)$/.test(s2)) fence = void 0;
      continue;
    }
    if (!s2 || /^(?: {4}|\t)/.test(raw)) continue;
    if (s2.length > 2048) return;
    fence = /^(`{3,}|~{3,})/.exec(s2)?.[1];
    if (fence || /^\[?!\[|^\[[^\]]+\]: https?:\/\//.test(s2)) continue;
    if (/^# /.test(s2) && !title && !intro.length && !section && !/^# (?:related|examples?|usage|history)\b/.test(s2)) {
      title = true;
      continue;
    }
    if (/^#{1,6} /.test(s2)) section = true;
    (section ? rest : intro).push(s2);
  }
  if (fence) return;
  const body = rest.join("\n");
  const restrictions = body.replace(/^(?:`\w+`|it) does not (?:check|validate) (?:if |whether )?(?:the )?array is sorted, [^.\n]{1,140}\./gm, "");
  if (/\b(?:only|except|never|unless|instead|throws?|unsupported|restricted|excludes?|must|rounded|descending|weighted|reverse[ds]?|not|doesn't|rejects?|fails?|limits?|special cases?)\b/.test(restrictions)) return;
  return { intro: intro.join(" ").replace(/\s+/g, " ").replace(/\.$/, ""), body };
}
var unary = (values) => values.map((x2) => [x2]);
var hasAnswer = (c2) => Object.hasOwn(c2, "equals");
var integer = Number.isSafeInteger;
function format(n2, separator = ",", decimal = ".") {
  if (![".", ","].includes(separator) || ![",", "."].includes(decimal)) return;
  if (typeof n2 !== "string" && !Number.isFinite(n2)) return;
  const [whole, fraction, ...extra] = String(n2).split(decimal);
  if (!/^-?\d{1,15}$/.test(whole) || extra.length || fraction !== void 0 && !/^\d+$/.test(fraction)) return;
  return whole.replace(/\B(?=(\d{3})+$)/g, separator) + (fraction === void 0 ? "" : decimal + fraction);
}
var rules = [
  {
    name: "grouping",
    arities: [1, 2, 3],
    matches: ({ intro, body }) => /^formats? numbers with (?:comma thousands separators?|commas)$/.test(intro) || !intro && /^\* \{string\} comma formatted number$/m.test(body) && /^#{2,6} \w+\(number, \[separator=','\], \[decimal\w*='\.'\]\)$/m.test(body),
    solve: format,
    inputs(calls) {
      const signed = calls.filter((c2) => c2.args.length === 1 && integer(c2.args[0]) && hasAnswer(c2));
      if (!signed.some((c2) => c2.args[0] >= 1e3) || !signed.some((c2) => c2.args[0] <= -1e3)) return [];
      return unary([99, 999, 1e3, 1234, 10005, 987654, 1e6, 12003456].flatMap((n2) => [n2, -n2]));
    }
  },
  {
    name: "positive-integer",
    arities: [1],
    matches: ({ intro }) => /^(?:checks? (?:if|whether)|returns? true (?:if|when)) (?:the |a )?(?:input|value|number) is a (?:positive integer|natural number)$/.test(intro),
    solve: (n2) => Number.isFinite(n2) ? integer(n2) && n2 > 0 : void 0,
    inputs: (calls) => calls.some((c2) => c2.args[0] === 0 && c2.equals === false) && calls.some((c2) => c2.equals === true) ? unary([-7, -1, 0, 1, 2, 11, 0.5, 2.5]) : []
  },
  {
    name: "hex-rgb",
    arities: [1],
    matches: ({ intro }) => /^converts? (?:a )?(?:colou?r )?hex(?:adecimal)? (?:colou?r|value) to rgb(?: array)?$/.test(intro),
    solve: (s2) => typeof s2 === "string" && /^#?[\da-f]{6}$/i.test(s2) ? s2.match(/[\da-f]{2}/gi).map((pair) => parseInt(pair, 16)) : void 0,
    inputs(calls) {
      const sample2 = calls.find((c2) => hasAnswer(c2) && new Set(c2.equals).size === 3);
      if (!sample2) return [];
      const prefix = sample2.args[0].startsWith("#") ? "#" : "";
      return unary(["000000", "01020f", "ff0000", "00ff00", "0000ff", "abcdef", "ffffff"].map((s2) => prefix + s2));
    }
  },
  {
    name: "chunks",
    arities: [2],
    matches: ({ intro }) => /^(?:a (?:tiny |small )?module that )?(?:turns?|splits?|divides?) (?:your |an |the )?array into chunks of (?:n-size|size n)$/.test(intro),
    solve: (a, n2) => Array.isArray(a) && integer(n2) && n2 > 0 && a.length > 0 && a.length % n2 === 0 ? Array.from({ length: a.length / n2 }, (_2, i2) => a.slice(i2 * n2, (i2 + 1) * n2)) : void 0,
    inputs: (calls) => calls.some((c2) => hasAnswer(c2) && c2.args[1] > 1 && c2.equals.length > 1) ? [1, 2, 3, 4].flatMap((n2) => [1, 2, 3].map((k2) => [Array.from({ length: n2 * k2 }, (_2, i2) => i2 + 1), n2])) : []
  },
  {
    name: "quantile",
    arities: [2],
    matches: ({ intro, body }) => /^(?:computes?|calculates?|returns?) (?:a |the )?quantile (?:for|of) (?:a )?sorted array of numbers(?:\. (?:it )?do(?:es)?n'?t do anything else(?:\. (?:very |extremely )?(?:easy|simple))?)?$/.test(intro) && !/\b(?:nearest|interpolation|exclusive|percent|percentile)\b|\((?:p|probability|q),/m.test(body),
    solve(a, p2) {
      if (!Array.isArray(a) || !a.length || !a.every((v, i2) => Number.isFinite(v) && (!i2 || a[i2 - 1] <= v)) || !Number.isFinite(p2) || p2 < 0 || p2 > 1) return;
      if (p2 === 0 || p2 === 1) return p2 ? a.at(-1) : a[0];
      if (p2 === 0.5 && a.length % 2) return a[(a.length - 1) / 2];
      return null;
    },
    inputs: () => [[1, 2, 7], [-8, -3, 0, 4, 9], [2, 2, 2, 4, 6], [3, 7, 12, 16, 19, 21, 23]].flatMap((a) => [0.5, 0, 1].map((p2) => [a, p2]))
  }
];
function mathReference(markdown, surface, examples2) {
  const docs = prose(markdown);
  if (!docs) return [];
  const rule = rules.find((r) => r.matches(docs));
  if (!rule) return [];
  const candidates2 = surface.filter((e2) => rule.arities.includes(e2.arity) && (rule.name !== "grouping" || !e2.export || e2.export === "default" || surface.length === 1));
  if (candidates2.length !== 1) return [];
  const [{ mode, export: key4 }] = candidates2;
  if (!["require", "import"].includes(mode) || mode === "import" && !key4) return [];
  const calls = examples2.filter((c2) => c2.mode === mode && c2.export === key4);
  if (!calls.length || examples2.length >= 80) return [];
  if (surface.length > 1 && !["chunks", "grouping"].includes(rule.name)) return [];
  if (surface.length > 1 && surface.some((e2) => e2 !== candidates2[0] && (e2.mode !== mode || !e2.export || !docs.body.split("\n").some((line) => line.replace(/^#{2,6} /, "").startsWith(e2.export.toLowerCase() + "("))))) return [];
  if (examples2.some((c2) => c2.mode !== mode || !surface.some((e2) => e2.export === c2.export))) return [];
  for (const c2 of calls) {
    if (!/^README:L\d+$/.test(c2.source) || !Array.isArray(c2.args) || !rule.arities.includes(c2.args.length) || c2.setup || c2.receiver || c2.project || c2.aliases || c2.inverse) return [];
    const expected = rule.solve(...c2.args);
    if (expected === void 0 || hasAnswer(c2) && (expected === null || !(0, import_node_util.isDeepStrictEqual)(expected, c2.equals))) return [];
  }
  return rule.inputs(calls).slice(0, 24).map((args) => ({
    mode,
    ...key4 !== void 0 ? { export: key4 } : {},
    args,
    equals: rule.solve(...args),
    source: "oracle:math:" + rule.name
  }));
}
function chunkDomain(checks) {
  const chunks = checks.filter((c2) => c2.source === "oracle:math:chunks");
  return (c2) => {
    if (!/^(?:explore:(?:edge|feedback|constraint:|path:)|boundary:)/.test(c2.source) || Object.hasOwn(c2, "equals") || !chunks.some((x2) => x2.mode === c2.mode && x2.export === c2.export)) return true;
    const [sequence, size] = c2.args;
    if (!sequence?.length || c2.args.length < 2) return true;
    return Number.isSafeInteger(size) && size > 0;
  };
}

// src/preflight.mjs
var import_node_path7 = require("node:path");

// src/consumers.mjs
var import_promises3 = require("node:fs/promises");
var import_node_path4 = require("node:path");
var import_satisfies = __toESM(require_satisfies(), 1);

// src/inspect.mjs
var import_node_crypto3 = require("node:crypto");
var import_promises2 = require("node:fs/promises");
var import_node_path2 = require("node:path");

// src/payload.mjs
var import_node_crypto = require("node:crypto");
var import_node_fs = require("node:fs");
var import_promises = require("node:fs/promises");
var import_node_path = require("node:path");
var import_consumers = require("node:stream/consumers");
var import_node_util2 = require("node:util");
var import_node_zlib = require("node:zlib");
var import_yauzl = __toESM(require_yauzl(), 1);
var MAX_BYTES = 2 ** 30;
var MAX_ENTRIES = 1e4;
var compare = (a, b2) => Buffer.compare(Buffer.from(a.path), Buffer.from(b2.path));
function namespace() {
  const root2 = /* @__PURE__ */ new Map();
  let bytes = 0, entries = 0;
  return (path, size, directory = false) => {
    if (++entries > MAX_ENTRIES) throw new Error("Payload exceeds 10000 entries");
    if (!Number.isSafeInteger(size) || size < 0 || (bytes += size) > MAX_BYTES)
      throw new Error("Invalid size or payload exceeds 1 GiB");
    if (typeof path !== "string" || !path.isWellFormed() || path.normalize("NFC") !== path || Buffer.byteLength(path) > 1024) throw new Error("Expected a short NFC UTF-8 payload path");
    const parts = path.split("/");
    if (parts.length > 64) throw new Error("Payload path exceeds 64 levels");
    let children = root2;
    for (const [i2, part] of parts.entries()) {
      if (!part || Buffer.byteLength(part) > 255 || /[\\:*?"<>|\x00-\x1f\x7f]|[. ]$/u.test(part) || /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(\.|$)/i.test(part))
        throw new Error("Nonportable payload path: " + JSON.stringify(path));
      const key4 = part.toUpperCase().normalize("NFC");
      const last = i2 === parts.length - 1;
      const folder = !last || directory;
      const item = children.get(key4) ?? { part, folder, children: /* @__PURE__ */ new Map() };
      if (item.part !== part || item.folder !== folder || last && item.explicit)
        throw new Error("Duplicate or ambiguous payload path: " + path);
      if (last) item.explicit = true;
      children.set(key4, item);
      children = item.children;
    }
  };
}
function validateFiles(files) {
  if (!Array.isArray(files) || !files.length) throw new Error("Empty or invalid payload manifest");
  const reserve = namespace();
  const rows = [];
  for (const row of files) {
    if (!row || Object.keys(row).length !== 3 || typeof row.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(row.sha256)) throw new Error("Invalid payload file record");
    const { path, sha256, size } = row;
    reserve(path, size);
    if (rows.length && compare(rows.at(-1), row) >= 0) throw new Error("Payload paths must be in UTF-8 byte order");
    rows.push({ path, sha256, size });
  }
  return (0, import_node_crypto.createHash)("sha256").update(JSON.stringify(rows)).digest("hex");
}
async function digest(stream, path, size, expectedCRC) {
  const hash = (0, import_node_crypto.createHash)("sha256");
  let count = 0, crc = 0;
  for await (const chunk of stream) {
    count += chunk.length;
    if (count > size) throw new Error("Payload grew while reading: " + path);
    hash.update(chunk);
    if (expectedCRC !== void 0) crc = (0, import_node_zlib.crc32)(chunk, crc);
  }
  if (count !== size) throw new Error("Payload size mismatch: " + path);
  if (expectedCRC !== void 0 && crc !== expectedCRC) throw new Error("ZIP CRC mismatch: " + path);
  return { path, sha256: hash.digest("hex"), size };
}
async function readZip(target, files, reserve) {
  const zip = await import_yauzl.default.openPromise(target, { autoClose: false, strictFileNames: true });
  try {
    const ranges = [];
    const readRange = (0, import_node_util2.promisify)(zip.openReadStreamLowLevel.bind(zip));
    let central = zip.fileSize - 22 - zip.comment.length;
    for await (const entry of zip.eachEntry()) {
      central -= 46 + entry.fileNameLength + entry.extraFieldLength + entry.fileCommentLength;
      const { fileName, fileNameRaw, externalFileAttributes: attrs, generalPurposeBitFlag: flags } = entry;
      if (!fileNameRaw.equals(Buffer.from(fileName)) || !(flags & 2048) && /[^\x00-\x7f]/.test(fileName))
        throw new Error("ZIP entry needs an unambiguous UTF-8 filename");
      const directory = fileName.endsWith("/");
      const path = directory ? fileName.slice(0, -1) : fileName;
      const type = attrs >>> 28;
      if (type && type !== (directory ? 4 : 8) || attrs & 1024 || !directory && attrs & 16)
        throw new Error("Unsupported ZIP link or file type: " + path);
      if (entry.isEncrypted() || directory && entry.uncompressedSize !== 0)
        throw new Error("Encrypted ZIP entry or nonempty directory record: " + path);
      reserve(path, entry.uncompressedSize, directory);
      const local = await zip.readLocalFileHeaderPromise(entry);
      const localName = import_yauzl.default.getFileNameLowLevel(flags, local.fileName, import_yauzl.default.parseExtraFields(local.extraField), true);
      const deferred = local.generalPurposeBitFlag & 8;
      const differs = (field) => local[field] !== entry[field] && !(deferred && local[field] === 0);
      if (!local.fileName.equals(fileNameRaw) || localName !== fileName || (flags | deferred) !== local.generalPurposeBitFlag || entry.compressionMethod !== local.compressionMethod || ["crc32", "compressedSize", "uncompressedSize"].some(differs))
        throw new Error("Inconsistent ZIP local header: " + path);
      const end = local.fileDataStart + entry.compressedSize;
      if (end > central) throw new Error("ZIP entry overlaps central directory: " + path);
      const descriptor = deferred && [entry.crc32, entry.compressedSize, entry.uncompressedSize];
      ranges.push([entry.relativeOffsetOfLocalHeader, end, descriptor]);
      const row = await digest(await zip.openReadStreamPromise(entry), path, entry.uncompressedSize, entry.crc32);
      if (!directory) files.push(row);
    }
    ranges.sort(([a], [b2]) => a - b2);
    if (ranges.length && ranges[0][0] !== 0) throw new Error("Unexpected ZIP prefix");
    for (const [i2, [, end, descriptor]] of ranges.entries()) {
      const gap = (ranges[i2 + 1]?.[0] ?? central) - end;
      if (descriptor ? gap !== 12 && gap !== 16 : gap !== 0)
        throw new Error("Unexpected ZIP member layout or unsupported ZIP64");
      if (descriptor) {
        const data2 = await (0, import_consumers.buffer)(await readRange(end, gap, 0, gap, false, gap));
        if (gap === 16) descriptor.unshift(134695760);
        if (descriptor.some((value, j) => value !== data2.readUInt32LE(j * 4)))
          throw new Error("Inconsistent ZIP data descriptor");
      }
    }
  } finally {
    zip.close();
  }
}
async function entryName(parent, part) {
  const exact = Buffer.from(part);
  const folded = part.toUpperCase();
  for await (const entry of await (0, import_promises.opendir)(parent, { encoding: "buffer" })) {
    if (entry.name.equals(exact)) return part;
    const name = entry.name.toString();
    if (name.toUpperCase() !== folded || !Buffer.from(name).equals(entry.name)) continue;
    const requested = await (0, import_promises.lstat)((0, import_node_path.join)(parent, part), { bigint: true });
    const actual = await (0, import_promises.lstat)((0, import_node_path.join)(parent, name), { bigint: true });
    if (requested.dev === actual.dev && requested.ino === actual.ino) return name;
  }
  throw new Error("Cannot identify directory entry: " + part);
}
async function snapshot(target, { raw = false, asZip = false, inputRoot } = {}) {
  const root2 = (0, import_node_path.resolve)(inputRoot ?? "", target);
  const files = [];
  const reserve = namespace();
  const initial = await (0, import_promises.lstat)(root2);
  const kind3 = initial.isDirectory() ? "directory" : !raw && (asZip || /\.zip$/i.test(root2)) ? "zip" : "file";
  async function visit(full, path2, stat) {
    if (stat.isSymbolicLink() || stat.isFile() && stat.nlink > 1)
      throw new Error("Linked payload entry: " + path2);
    if (stat.isDirectory()) {
      if (full !== root2) reserve(path2, 0, true);
      for await (const item of await (0, import_promises.opendir)(full, { encoding: "buffer" })) {
        const name = item.name.toString();
        if (!Buffer.from(name).equals(item.name)) throw new Error("Invalid UTF-8 filename");
        const child = (0, import_node_path.join)(full, name);
        await visit(child, path2 ? path2 + "/" + name : name, await (0, import_promises.lstat)(child));
      }
    } else if (!stat.isFile()) {
      throw new Error("Unsupported payload type: " + path2);
    } else if (kind3 === "zip") {
      if (stat.size > MAX_BYTES + 64 * 1024 ** 2) throw new Error("ZIP exceeds 1088 MiB");
      await readZip(full, files, reserve);
    } else {
      reserve(path2, stat.size);
      files.push(await digest((0, import_node_fs.createReadStream)(full), path2, stat.size));
    }
    const after = await (0, import_promises.lstat)(full);
    if (stat.ino !== after.ino || stat.size !== after.size || stat.ctimeMs !== after.ctimeMs)
      throw new Error("Payload changed while reading: " + path2);
  }
  let path = kind3 === "zip" ? (0, import_node_path.basename)(root2) : "";
  if (inputRoot || kind3 === "file") {
    let parent = inputRoot ?? (0, import_node_path.dirname)(root2);
    const parts = inputRoot ? target.split("/") : [(0, import_node_path.basename)(root2)];
    const names = [];
    for (const part of parts) {
      names.push(await entryName(parent, part));
      parent = (0, import_node_path.join)(parent, part);
    }
    path = names.join("/");
  }
  await visit(root2, path, initial);
  files.sort(compare);
  return { kind: kind3, sha256: validateFiles(files), files };
}

// src/witness.mjs
var import_node_crypto2 = require("node:crypto");
var import_node_fs2 = require("node:fs");
async function hashFile(file) {
  const hash = (0, import_node_crypto2.createHash)("sha256");
  for await (const chunk of (0, import_node_fs2.createReadStream)(file)) hash.update(chunk);
  return hash.digest("hex");
}

// src/declarations.mjs
function declarations(manifest, names) {
  const byPath = /* @__PURE__ */ new Map();
  const skipped = [];
  const record2 = (value) => value && typeof value === "object" && !Array.isArray(value);
  const safe3 = (path) => !/[\\:*?"<>|#%\[\]{}\x00-\x1f\x7f]/.test(path) && path.split("/").every((s2) => s2 && s2 === s2.trim() && !s2.endsWith(".") && !/^node_modules$/i.test(s2));
  function add(field, value, exact = false) {
    if (value === null) return;
    if (typeof value !== "string") return skipped.push(field);
    const path = value.replace(/^\.\//, "");
    if (!safe3(path)) return skipped.push(field);
    if (!exact && !names.has(path)) {
      if (!/[^/.]\.[^/.]+$/.test(path)) return skipped.push(field);
      if ([".js", ".json", ".node", ".mjs", ".cjs", ".ts", ".d.ts"].some((ext) => names.has(path + ext)))
        return skipped.push(field);
      for (const name of names) if (name.startsWith(path + "/")) return skipped.push(field);
    }
    if (!byPath.has(path)) byPath.set(path, []);
    byPath.get(path).push(field);
  }
  function visit(field, value, depth) {
    if (value === null) return;
    if (typeof value === "string" && value.startsWith("./")) return add(field, value, true);
    if (!record2(value) || depth > 64) return skipped.push(field);
    const keys = Object.keys(value);
    if (!keys.length) return skipped.push(field);
    const subpaths = keys.some((k2) => k2.startsWith("."));
    if (subpaths && (depth || keys.some((k2) => !k2.startsWith(".")))) return skipped.push(field);
    for (const key4 of keys) {
      if (value[key4] === null) continue;
      const label = field + "[" + key4 + "]";
      const valid = subpaths ? key4 === "." || key4.startsWith("./") && safe3(key4.slice(2)) : safe3(key4) && !/^\d+$/.test(key4);
      if (label.length > 2048) throw new Error("Excessive export label");
      if (valid) visit(label, value[key4], depth + 1);
      else skipped.push(label);
    }
  }
  for (const field of ["main", "module", "types", "typings"]) {
    if (Object.hasOwn(manifest, field)) add(field, manifest[field]);
  }
  if (record2(manifest.bin)) {
    for (const [name, value] of Object.entries(manifest.bin)) {
      const field = "bin[" + name + "]";
      if (safe3(name) && !name.includes("/")) add(field, value, true);
      else skipped.push(field);
    }
  } else if (Object.hasOwn(manifest, "bin")) add("bin", manifest.bin, true);
  if (Object.hasOwn(manifest, "exports")) visit("exports", manifest.exports, 0);
  const targets = [...byPath.keys()].sort().map((path) => ({ path, fields: byPath.get(path).sort() }));
  return { targets, skipped: skipped.sort() };
}

// src/npm-archive.mjs
var import_node_zlib2 = require("node:zlib");

// node_modules/tar/dist/esm/core.min.js
var n = (e2) => ArrayBuffer.isView(e2) && e2[Symbol.toStringTag] === `Uint8Array`;
var o = new TextDecoder(`utf-8`, { ignoreBOM: true });
var s = new TextEncoder();
var c = (e2) => {
  let t = e2.length;
  for (let n2 = 0; n2 < e2.length; n2++) {
    let r = e2.charCodeAt(n2);
    r < 128 || (r < 2048 ? t += 1 : r >= 55296 && r <= 56319 && (e2.charCodeAt(n2 + 1) & 64512) == 56320 ? (t += 2, n2++) : t += 2);
  }
  return t;
};
var l = (e2, t = 0, n2 = e2.length) => {
  let r = ``;
  for (let i2 = t; i2 < n2; i2++) {
    let a = e2[i2];
    if (a >= 128) return o.decode(e2.subarray(t, n2));
    r += String.fromCharCode(a);
  }
  return r;
};
var u = (e2, t, n2, r) => {
  let { written: i2 } = s.encodeInto(e2, t.subarray(n2, n2 + r));
  t.fill(0, n2 + i2, n2 + r);
};
var d = (e2, t, n2) => {
  for (let r = 0; r < e2.length; r++) t[n2 + r] = e2.charCodeAt(r);
};
var f = (e2, t) => {
  if (Number.isSafeInteger(e2)) e2 < 0 ? m(e2, t) : p(e2, t);
  else throw Error(`cannot encode number outside of javascript safe integer range`);
  return t;
};
var p = (e2, t) => {
  t[0] = 128;
  for (var n2 = t.length; n2 > 1; n2--) t[n2 - 1] = e2 & 255, e2 = Math.floor(e2 / 256);
};
var m = (e2, t) => {
  t[0] = 255;
  var n2 = false;
  e2 *= -1;
  for (var r = t.length; r > 1; r--) {
    var i2 = e2 & 255;
    e2 = Math.floor(e2 / 256), n2 ? t[r - 1] = ne(i2) : i2 === 0 ? t[r - 1] = 0 : (n2 = true, t[r - 1] = re(i2));
  }
};
var h = (e2) => {
  let t = e2[0], n2 = t === 128 ? te(e2.subarray(1, e2.length)) : t === 255 ? ee(e2) : null;
  if (n2 === null) throw Error(`invalid base256 encoding`);
  if (!Number.isSafeInteger(n2)) throw Error(`parsed number outside of javascript safe integer range`);
  return n2;
};
var ee = (e2) => {
  for (var t = e2.length, n2 = 0, r = false, i2 = t - 1; i2 > -1; i2--) {
    var a = Number(e2[i2]), o2;
    r ? o2 = ne(a) : a === 0 ? o2 = a : (r = true, o2 = re(a)), o2 !== 0 && (n2 -= o2 * 256 ** (t - i2 - 1));
  }
  return n2;
};
var te = (e2) => {
  for (var t = e2.length, n2 = 0, r = t - 1; r > -1; r--) {
    var i2 = Number(e2[r]);
    i2 !== 0 && (n2 += i2 * 256 ** (t - r - 1));
  }
  return n2;
};
var ne = (e2) => (255 ^ e2) & 255;
var re = (e2) => (255 ^ e2) + 1 & 255;
var g = (e2) => {
  let t = e2.charCodeAt(0) === 47, n2 = [];
  for (let r2 of e2.split(`/`)) r2 !== `` && r2 !== `.` && (r2 === `..` ? n2.length && n2[n2.length - 1] !== `..` ? n2.pop() : t || n2.push(r2) : n2.push(r2));
  let r = n2.length && e2.charCodeAt(e2.length - 1) === 47, i2 = n2.join(`/`) + (r ? `/` : ``);
  return t ? `/` + i2 : i2 || (e2.endsWith(`/`) ? `./` : `.`);
};
var _ = (e2) => {
  let t = e2.length;
  for (; t > 1 && e2.charCodeAt(t - 1) === 47; ) t--;
  let n2 = e2.lastIndexOf(`/`, t - 1);
  return n2 === -1 ? `.` : n2 === 0 ? `/` : n2 === 1 && e2.charCodeAt(0) === 47 ? `//` : e2.slice(0, n2);
};
var ae = (e2) => {
  let t = e2.length;
  for (; t > 0 && e2.charCodeAt(t - 1) === 47; ) t--;
  return e2.slice(e2.lastIndexOf(`/`, t - 1) + 1, t);
};
var b = (e2) => x.has(e2);
var x = /* @__PURE__ */ new Map([[`0`, `File`], [``, `OldFile`], [`1`, `Link`], [`2`, `SymbolicLink`], [`3`, `CharacterDevice`], [`4`, `BlockDevice`], [`5`, `Directory`], [`6`, `FIFO`], [`7`, `ContiguousFile`], [`g`, `GlobalExtendedHeader`], [`x`, `ExtendedHeader`], [`A`, `SolarisACL`], [`D`, `GNUDumpDir`], [`I`, `Inode`], [`K`, `NextFileHasLongLinkpath`], [`L`, `NextFileHasLongPath`], [`M`, `ContinuationFile`], [`N`, `OldGnuLongPath`], [`S`, `SparseFile`], [`V`, `TapeVolumeHeader`], [`X`, `OldExtendedHeader`]]);
var S = new Map(Array.from(x).map((e2) => [e2[1], e2[0]]));
var ue = (e2) => e2 === void 0 || e2 < 0 ? void 0 : e2;
var C = class {
  cksumValid = false;
  needPax = false;
  nullBlock = false;
  block;
  path;
  mode;
  uid;
  gid;
  size;
  cksum;
  #e = `Unsupported`;
  linkpath;
  uname;
  gname;
  devmaj = 0;
  devmin = 0;
  atime;
  ctime;
  mtime;
  charset;
  comment;
  sparse;
  constructor(e2, t = 0, r, i2) {
    n(e2) ? this.decode(e2, t || 0, r, i2) : e2 && this.#t(e2);
  }
  decode(e2, t, n2, r) {
    if (t ||= 0, !e2 || !(e2.length >= t + 512)) throw Error(`need 512 bytes for header`);
    let i2 = w(e2, t + 156, 1), a = /^[xgXLK]$/.test(i2), o2 = a ? void 0 : n2, s2 = a ? void 0 : r;
    if (this.path = o2?.path ?? w(e2, t, 100), this.mode = o2?.mode ?? s2?.mode ?? T(e2, t + 100, 8), this.uid = o2?.uid ?? s2?.uid ?? T(e2, t + 108, 8), this.gid = o2?.gid ?? s2?.gid ?? T(e2, t + 116, 8), this.size = ue(o2?.size ?? rt(e2, t + 124)), this.mtime = o2?.mtime ?? s2?.mtime ?? et(e2, t + 136, 12), this.cksum = it(e2, t + 148), s2 && this.#t(s2, true), o2 && this.#t(o2), b(i2) && (this.#e = i2 || `0`), this.#e === `5` && (this.size = 0), this.#e === `0` && this.path.slice(-1) === `/` && (this.#e = `5`), this.linkpath = w(e2, t + 157, 100), l(e2, t + 257, t + 263) === `ustar\0`) {
      if (this.uname = o2?.uname ?? s2?.uname ?? w(e2, t + 265, 32), this.gname = o2?.gname ?? s2?.gname ?? w(e2, t + 297, 32), this.devmaj = o2?.devmaj ?? s2?.devmaj ?? T(e2, t + 329, 8) ?? 0, this.devmin = o2?.devmin ?? s2?.devmin ?? T(e2, t + 337, 8) ?? 0, e2[t + 475] !== 0) {
        let n3 = w(e2, t + 345, 155);
        n3 && (this.path = n3 + `/` + this.path);
      } else {
        let i3 = w(e2, t + 345, 130);
        i3 && (this.path = i3 + `/` + this.path), this.atime = n2?.atime ?? r?.atime ?? et(e2, t + 476, 12), this.ctime = n2?.ctime ?? r?.ctime ?? et(e2, t + 488, 12);
      }
    }
    let c2 = 256, u2 = 0;
    for (let n3 = t; n3 < t + 148; n3++) c2 += e2[n3], u2 += e2[n3] >> 7;
    for (let n3 = t + 156; n3 < t + 512; n3++) c2 += e2[n3], u2 += e2[n3] >> 7;
    this.cksumValid = c2 === this.cksum || c2 - 256 * u2 === this.cksum, this.cksum === void 0 && c2 === 256 && (this.nullBlock = true);
  }
  #t(e2, t = false) {
    Object.assign(this, Object.fromEntries(Object.entries(e2).filter(([e3, n2]) => !(n2 == null || e3 === `size` && (t || Number(n2) < 0) || e3 === `path` && t || e3 === `linkpath` && t || e3 === `global`))));
  }
  encode(e2, t = 0) {
    if (e2 ||= this.block = /* @__PURE__ */ new Uint8Array(512), this.#e === `Unsupported` && (this.#e = `0`), !(e2.length >= t + 512)) throw Error(`need 512 bytes for header`);
    let n2 = this.ctime || this.atime ? 130 : 155, r = de(this.path || ``, n2), i2 = r[0], a = r[1];
    this.needPax = !!r[2], this.needPax = O(e2, t, 100, i2) || this.needPax, this.needPax = E(e2, t + 100, 8, this.mode) || this.needPax, this.needPax = E(e2, t + 108, 8, this.uid) || this.needPax, this.needPax = E(e2, t + 116, 8, this.gid) || this.needPax, this.needPax = E(e2, t + 124, 12, this.size) || this.needPax, this.needPax = D(e2, t + 136, 12, this.mtime) || this.needPax, e2[t + 156] = Number(this.#e.codePointAt(0)), this.needPax = O(e2, t + 157, 100, this.linkpath) || this.needPax, d(`ustar\x0000`, e2, t + 257), this.needPax = O(e2, t + 265, 32, this.uname) || this.needPax, this.needPax = O(e2, t + 297, 32, this.gname) || this.needPax, this.needPax = E(e2, t + 329, 8, this.devmaj) || this.needPax, this.needPax = E(e2, t + 337, 8, this.devmin) || this.needPax, this.needPax = O(e2, t + 345, n2, a) || this.needPax, e2[t + 475] === 0 ? (this.needPax = O(e2, t + 345, 130, a) || this.needPax, this.needPax = D(e2, t + 476, 12, this.atime) || this.needPax, this.needPax = D(e2, t + 488, 12, this.ctime) || this.needPax) : this.needPax = O(e2, t + 345, 155, a) || this.needPax;
    let o2 = 256;
    for (let n3 = t; n3 < t + 148; n3++) o2 += e2[n3];
    for (let n3 = t + 156; n3 < t + 512; n3++) o2 += e2[n3];
    return this.cksum = o2, E(e2, t + 148, 8, this.cksum), this.cksumValid = true, this.needPax;
  }
  get type() {
    return this.#e === `Unsupported` ? this.#e : x.get(this.#e);
  }
  get typeKey() {
    return this.#e;
  }
  set type(e2) {
    let t = String(S.get(e2));
    if (b(t) || t === `Unsupported`) this.#e = t;
    else if (b(e2)) this.#e = e2;
    else throw TypeError(`invalid entry type: ` + e2);
  }
};
var de = (e2, t) => {
  if (c(e2) < 100) return [e2, ``, false];
  let n2 = e2.charAt(0) === `/` ? `/` : `.`, r = _(e2), i2 = ae(e2), a = true;
  do {
    if (r.length <= t && c(r) <= t) {
      if (!a) {
        let t2 = r.length, n3 = e2.length;
        for (; e2.charCodeAt(t2) === 47; ) t2++;
        for (; n3 > t2 && e2.charCodeAt(n3 - 1) === 47; ) n3--;
        i2 = g(e2.slice(t2, n3));
      }
      return c(i2) <= 100 ? [i2, r, false] : [i2.slice(0, 99), r, true];
    }
    r = _(r), a = false;
  } while (r !== n2);
  return [e2.slice(0, 99), ``, true];
};
var w = (e2, t, n2) => {
  let r = t, i2 = Math.min(t + n2, e2.length);
  for (; r < i2 && e2[r] !== 0; ) r++;
  return l(e2, t, r);
};
var et = (e2, t, n2) => tt(T(e2, t, n2));
var tt = (e2) => e2 === void 0 ? void 0 : /* @__PURE__ */ new Date(e2 * 1e3);
var T = (e2, t, n2) => Number(e2[t]) & 128 ? nt(e2.subarray(t, t + n2)) : st(e2, t, n2);
var nt = (e2) => {
  try {
    return h(e2);
  } catch {
  }
};
var rt = (e2, t) => {
  if (Number(e2[t]) & 128) return T(e2, t, 12);
  let n2 = Math.min(t + 12, e2.length), r = t;
  for (; r < n2 && e2[r] === 32; ) r++;
  let i2 = 0, a = 0;
  for (; r < n2 && (a = e2[r] - 48) >= 0 && a < 8; ) i2 = i2 * 8 + a, r++;
  for (; r < n2 && e2[r] === 32; ) r++;
  for (; r < n2; ) if (e2[r++] !== 0) return;
  return i2;
};
var it = (e2, t) => {
  let n2 = Math.min(t + 8, e2.length), r = t;
  for (; r < n2 && at(e2[r]); ) r++;
  let i2 = r, a = 0, o2 = 0;
  for (; r < n2 && (o2 = e2[r] - 48) >= 0 && o2 < 8; ) a = a * 8 + o2, r++;
  if (r !== i2) return r === n2 || e2[r] === 0 || at(e2[r]) ? a : void 0;
};
var at = (e2) => e2 === 32 || e2 >= 9 && e2 <= 13;
var ot = (e2) => isNaN(e2) ? void 0 : e2;
var st = (e2, t, n2) => {
  let r = Number(e2[t]) - 48;
  if (!(r >= 0 && r < 8)) return ot(parseInt(w(e2, t, n2).trim(), 8));
  let i2 = Math.min(t + n2, e2.length), a = 0, o2 = t;
  for (; o2 < i2 && (r = e2[o2] - 48) >= 0 && r < 8; ) a = a * 8 + r, o2++;
  return a;
};
var ct = { 12: 8589934591, 8: 2097151 };
var E = (e2, t, n2, r) => r === void 0 ? false : r > ct[n2] || r < 0 ? (f(r, e2.subarray(t, t + n2)), true) : (lt(e2, t, n2, r), false);
var lt = (e2, t, n2, r) => d(ut(r, n2), e2, t);
var ut = (e2, t) => dt(Math.floor(e2).toString(8), t);
var dt = (e2, t) => (e2.length === t - 1 ? e2 : `0`.repeat(t - e2.length - 2) + e2 + ` `) + `\0`;
var D = (e2, t, n2, r) => r !== void 0 && E(e2, t, n2, Math.floor(r.getTime() / 1e3));
var O = (e2, t, n2, r) => r !== void 0 && (u(r, e2, t, n2), r.length !== c(r) || r.length > n2);
var en = /^\d+$/;
var k = class e {
  atime;
  mtime;
  ctime;
  charset;
  comment;
  gid;
  uid;
  gname;
  uname;
  linkpath;
  dev;
  ino;
  nlink;
  path;
  size;
  mode;
  sparse;
  global;
  constructor(e2, t = false) {
    this.atime = e2.atime, this.charset = e2.charset, this.comment = e2.comment, this.ctime = e2.ctime, this.dev = e2.dev, this.gid = e2.gid, this.global = t, this.gname = e2.gname, this.ino = e2.ino, this.linkpath = e2.linkpath, this.mtime = e2.mtime, this.nlink = e2.nlink, this.path = e2.path, this.size = e2.size, this.sparse = e2.sparse, this.uid = e2.uid, this.uname = e2.uname;
  }
  encode() {
    let e2 = this.encodeBody();
    if (e2 === ``) return /* @__PURE__ */ new Uint8Array();
    let t = c(e2), n2 = 512 * Math.ceil(1 + t / 512), r = new Uint8Array(n2);
    return new C({ path: (`PaxHeader/` + ae(this.path ?? ``)).slice(0, 99), mode: this.mode || 420, uid: this.uid, gid: this.gid, size: t, mtime: this.mtime, type: this.global ? `GlobalExtendedHeader` : `ExtendedHeader`, linkpath: ``, uname: this.uname || ``, gname: this.gname || ``, devmaj: 0, devmin: 0, atime: this.atime, ctime: this.ctime }).encode(r), u(e2, r, 512, t), r;
  }
  encodeBody() {
    return this.encodeField(`path`) + this.encodeField(`ctime`) + this.encodeField(`atime`) + this.encodeField(`dev`) + this.encodeField(`ino`) + this.encodeField(`nlink`) + this.encodeField(`charset`) + this.encodeField(`comment`) + this.encodeField(`gid`) + this.encodeField(`gname`) + this.encodeField(`linkpath`) + this.encodeField(`mtime`) + this.encodeField(`size`) + this.encodeField(`uid`) + this.encodeField(`uname`);
  }
  encodeField(e2) {
    if (this[e2] === void 0) return ``;
    let t = this[e2], n2 = typeof t == `object` ? t.getTime() / 1e3 : t, r = ` ` + (e2 === `dev` || e2 === `ino` || e2 === `nlink` ? `SCHILY.` : ``) + e2 + `=` + n2 + `
`, i2 = c(r), a = Math.floor(Math.log(i2) / Math.log(10)) + 1;
    return i2 + a >= 10 ** a && (a += 1), a + i2 + r;
  }
  static parse(t, n2, r = false) {
    return e.parseBytes(new TextEncoder().encode(t), n2, r);
  }
  static parseBytes(t, n2, r = false) {
    return new e(tn(nn(t), n2), r);
  }
};
var tn = (e2, t) => t ? Object.assign({}, t, e2) : e2;
var nn = (e2) => {
  let t = /* @__PURE__ */ Object.create(null), n2 = 0;
  for (; n2 < e2.length && e2[n2] !== 0; ) {
    let r = n2;
    for (; r < e2.length && e2[r] >= 48 && e2[r] <= 57; ) r++;
    let i2 = n2 + Number(l(e2, n2, r));
    if (r === n2 || e2[r] !== 32 || e2[r + 1] === 32 || e2[r + 1] === 9 || i2 <= r + 1 || i2 > e2.length || e2[i2 - 1] !== 10) throw Error(`invalid PAX record`);
    rn(t, l(e2, r + 1, i2 - 1)), n2 = i2;
  }
  return t;
};
var rn = (e2, t) => {
  let n2 = t.split(`=`);
  if (n2.length === 1) throw Error(`invalid PAX record`);
  let r = n2.shift();
  if (!r) return e2;
  let i2 = r.replace(/^SCHILY\.(dev|ino|nlink)/, `$1`);
  i2.startsWith(`GNU.sparse.`) && (e2.sparse = true);
  let a = n2.join(`=`), o2 = a.indexOf(`\0`), s2 = o2 === -1 ? a : a.slice(0, o2);
  switch (i2) {
    case `path`:
    case `linkpath`:
    case `type`:
    case `charset`:
    case `comment`:
    case `gname`:
    case `uname`:
      e2[i2] = s2;
      break;
    case `ctime`:
    case `atime`:
    case `mtime`:
      let t2 = /* @__PURE__ */ new Date(Number(s2) * 1e3);
      isNaN(t2.getTime()) || (e2[i2] = t2);
      break;
    case `size`:
      if (!en.test(a) || !Number.isSafeInteger(+a)) throw Error(`invalid PAX size`);
      e2[i2] = +a;
      break;
    case `gid`:
    case `uid`:
    case `dev`:
    case `ino`:
    case `nlink`:
    case `mode`:
      if (!en.test(s2.trim())) break;
      let n3 = +s2;
      if (!Number.isSafeInteger(n3)) break;
      e2[i2] = n3;
  }
  return e2;
};
var M = (e2, t) => Object.assign(/* @__PURE__ */ Object.create(null), e2, t);
var sn = /* @__PURE__ */ new Set([`File`, `OldFile`, `ContiguousFile`]);
var cn = /* @__PURE__ */ new Set([`File`, `OldFile`, `Link`, `SymbolicLink`, `CharacterDevice`, `BlockDevice`, `Directory`, `FIFO`, `ContiguousFile`, `GNUDumpDir`, `SparseFile`]);
var P = (e2) => e2.replaceAll(`\\`, `/`);
var F = class {
  header;
  extended;
  globalExtended;
  type;
  path;
  mode;
  uid;
  gid;
  uname;
  gname;
  size;
  mtime;
  atime;
  ctime;
  linkpath;
  devmaj;
  devmin;
  dev;
  ino;
  nlink;
  absolute;
  ignore;
  invalid = false;
  unsupported = false;
  constructor(e2, t, n2, r = false) {
    if (!e2.path) throw Error(`no path provided for tar.ReadEntry`);
    this.header = e2, this.extended = t, this.globalExtended = n2, this.type = e2.sparse && sn.has(e2.type) ? `SparseFile` : e2.type, this.ignore = !cn.has(this.type), this.path = r ? P(e2.path) : e2.path, this.mode = e2.mode && e2.mode & 4095, this.uid = e2.uid, this.gid = e2.gid, this.uname = e2.uname, this.gname = e2.gname, this.size = e2.size ?? 0, this.mtime = e2.mtime, this.atime = e2.atime, this.ctime = e2.ctime;
    let i2 = this.type === `Link` || this.type === `SymbolicLink`;
    this.linkpath = i2 && e2.linkpath ? r ? P(e2.linkpath) : e2.linkpath : void 0, this.devmaj = e2.devmaj, this.devmin = e2.devmin, n2 && this.#e(n2), t && (this.#e(t), t.path != null && (this.path = r ? P(t.path) : t.path), i2 && t.linkpath != null && (this.linkpath = r ? P(t.linkpath) : t.linkpath));
  }
  #e(e2) {
    e2.uid != null && (this.uid = e2.uid), e2.gid != null && (this.gid = e2.gid), e2.uname != null && (this.uname = e2.uname), e2.gname != null && (this.gname = e2.gname), e2.mtime != null && (this.mtime = e2.mtime), e2.atime != null && (this.atime = e2.atime), e2.ctime != null && (this.ctime = e2.ctime), e2.dev != null && (this.dev = e2.dev), e2.ino != null && (this.ino = e2.ino), e2.nlink != null && (this.nlink = e2.nlink);
  }
};
var ln = new TextDecoder();
var tr = (e2, t, n2, r) => (e2.file && (r.file = e2.file), r.code = typeof n2 == `object` && n2.code || t, r.tarCode = t, r);
var I = (e2, t, n2, r = {}) => Object.assign(typeof n2 == `object` ? n2 : /* @__PURE__ */ Error(`${t}: ${n2}`), tr(e2, t, n2, r));
var L = (e2, t, n2, r = {}) => {
  let i2 = Object.hasOwn(r, `recoverable`) && r.recoverable === false;
  if (e2.strict || i2) throw I(e2, t, n2, r);
  tr(e2, t, n2, r), typeof n2 == `object` && (r = Object.assign(n2, r), n2 = n2.message), e2.onwarn?.(t, n2, r);
};
var R = { type: `entryEnd` };
var nr = { type: `end` };
var rr = /* @__PURE__ */ new Set([`ExtendedHeader`, `OldExtendedHeader`, `GlobalExtendedHeader`, `NextFileHasLongPath`, `NextFileHasLongLinkpath`]);
var ir = /* @__PURE__ */ new Set([`Link`, `SymbolicLink`, `CharacterDevice`, `BlockDevice`, `FIFO`, `TapeVolumeHeader`]);
var ar = (e2, t, n2) => {
  for (let r = 0; r < n2; r++) if (!e2[t + r * 24] || !e2[t + r * 24 + 12]) return false;
  return true;
};
var or = (e2) => {
  let t = e2.indexOf(0);
  return l(e2, 0, t === -1 ? e2.length : t);
};
var z = class {
  maxMetaEntrySize;
  position = 0;
  offset = 0;
  #e;
  #t;
  #n;
  #r = [];
  #i;
  #a = 0;
  #o;
  #s = 0;
  #c = 0;
  #l;
  #u;
  #d;
  #f = 0;
  #p = 0;
  #m = 0;
  #h;
  #g;
  #_;
  #v;
  #y;
  #b = false;
  #x;
  #S = false;
  #C = false;
  #w = 0;
  constructor(e2 = {}, t) {
    e2 = this.#e = M(e2), this.maxMetaEntrySize = e2.maxMetaEntrySize || 1048576, this.#t = e2.filter;
    let n2 = e2.platform === `win32`;
    this.#n = t ?? ((e3, t2, r) => new F(e3, t2, r, n2));
  }
  warn(e2, t, n2) {
    L(this.#e, e2, t, n2);
  }
  push(e2) {
    this.#b || this.#r.push(e2);
  }
  end() {
    this.#b = true;
  }
  get bodyRemain() {
    let e2 = this.#i, t = this.#c;
    return t !== 2 && t !== 3 || this.#r.length || e2 && this.#a < e2.length ? 0 : this.#m;
  }
  skipBody() {
    this.#C = this.#c === 2, this.offset += this.#m, this.#p = this.#m = 0, this.#T();
  }
  next() {
    if (this.#C) return this.#C = false, R;
    for (; ; ) {
      let e2 = this.#i, t = this.#a;
      if (!e2 || t === e2.length) {
        if (e2 = this.#i = this.#r.shift(), t = this.#a = 0, !e2) {
          if (!this.#b || this.#w === 2) return;
          let e3 = this.#E();
          if (e3) return e3;
        }
        continue;
      }
      let n2 = e2.length - t, r = this.#c;
      if (r <= 1) {
        let r2;
        if (this.#s === 0 && n2 >= 512) this.#a = t + 512, r2 = this.#D(e2, t);
        else {
          let i3 = this.#o ??= /* @__PURE__ */ new Uint8Array(512), a2 = Math.min(512 - this.#s, n2);
          if (i3.set(e2.subarray(t, t + a2), this.#s), this.#a = t + a2, this.#s += a2, this.#s < 512) continue;
          this.#s = 0, r2 = this.#D(i3, 0);
        }
        if (r2) return r2;
        continue;
      }
      let i2 = this.#m, a = n2 < i2 ? n2 : i2, o2 = this.#p, s2 = a < o2 ? a : o2;
      this.#a = t + a, this.offset += a, this.#m = i2 - a, this.#p = o2 - s2;
      let c2 = a === i2;
      if (r === 4) {
        let n3 = this.#d;
        n3.set(e2.subarray(t, t + s2), this.#f), this.#f += s2, c2 && (this.#T(), this.#j(n3));
      } else if (c2 && this.#T(), r !== 3) {
        if (s2 === 0) {
          if (c2) return R;
        } else return this.#C = c2, { type: `body`, data: s2 === e2.length ? e2 : e2.subarray(t, t + s2) };
      }
    }
  }
  #T() {
    let e2 = this.#l;
    e2 && (this.position = this.offset, this.#l = void 0), !e2?.invalid && !this.#S && (this.#x = true), this.#S = false, this.#c = 1;
  }
  #E() {
    let e2 = this.#c;
    if (e2 > 1) {
      let t = this.#l, n2 = (512 - this.#m % 512) % 512, r = this.#m + n2;
      this.#l = void 0, this.#d = void 0, this.#c = 1, !t?.invalid && !this.#S && (this.#x = true), this.#S = false, this.#C = e2 === 2, this.warn(`TAR_BAD_ARCHIVE`, `Truncated input (needed ${r} more bytes, only ${n2} available)`, { entry: t, header: this.#u });
    } else {
      if (this.#C) return this.#C = false, R;
      if (this.#y) this.#y = void 0, this.warn(`TAR_BAD_ARCHIVE`, `Truncated input (in the extension blocks of a GNU sparse header)`, { header: this.#u });
      else return this.#w === 0 && (this.#w = 1, e2 === 0 || this.#x === false) && this.warn(`TAR_BAD_ARCHIVE`, `Unrecognized archive format`), this.#w = 2, nr;
    }
  }
  #D(e2, t) {
    this.offset += 512, this.#x === void 0 && (this.#x = false);
    let n2 = this.#y;
    if (n2) {
      let r2 = this.#u;
      if (!e2[t + 504]) return this.#y = void 0, this.#O(r2, n2.ex);
      ar(e2, t, 21) || this.#A(`GNU sparse extension block with an unused extent`, r2);
      return;
    }
    let r = this.#h, i2 = this.#g, a = this.#_;
    (i2 !== void 0 || a !== void 0) && (r = Object.assign(/* @__PURE__ */ Object.create(null), r), r.path ??= i2, r.linkpath ??= a);
    let o2 = new C(e2, t, r, this.#v);
    if (o2.nullBlock) {
      this.#b = true, this.#i = void 0, this.#r.length = 0, this.#s = 0, this.#c = 1;
      return;
    }
    let s2 = o2.type, c2 = rr.has(s2);
    if (!o2.cksumValid) {
      this.#k(o2, `checksum failure`, false);
      return;
    }
    let u2 = l(e2, t + 257, t + 265);
    e2[t + 345] && u2.startsWith(`ustar`) && u2[5] !== `\0` && u2 !== `ustar  \0` && this.#A(`prefix with an unknown ustar magic`, o2);
    let d2 = o2.size;
    d2 === void 0 && this.#A(`invalid size`, o2), (d2 && ir.has(s2) || s2 === `Directory` && r?.size) && this.#A(`${s2} entry with a body`, o2), d2 && !c2 && s2 !== `GNUDumpDir` && o2.path?.endsWith(`/`) && this.#A(`entry with a body and a directory name`, o2);
    let f2 = false;
    if (e2[t + 482]) {
      let n3 = u2 === `ustar  \0`;
      s2 === `SparseFile` ? (n3 && ar(e2, t + 386, 4) || this.#A(`GNU sparse extension without the GNU magic and 4 extents`, o2), f2 = true) : n3 && e2[t + 386] && this.#A(`GNU sparse extension in a ${s2} header`, o2);
    }
    if (!o2.path && !c2) f2 && this.#A(`path is required`, o2), this.#k(o2, `path is required`, true);
    else if ((s2 === `Link` || s2 === `SymbolicLink`) && !(r?.linkpath ?? o2.linkpath)) this.#k(o2, `linkpath required`, true);
    else if (this.#u = o2, this.#p = d2, this.#m = 512 * Math.ceil(d2 / 512), d2 || (this.#x = true), c2) d2 > this.maxMetaEntrySize && this.#A(`${s2} entry larger than maxMetaEntrySize`, o2), (s2 === `NextFileHasLongPath` ? i2 !== void 0 : s2 === `NextFileHasLongLinkpath` ? a !== void 0 : s2 !== `GlobalExtendedHeader` && this.#h) && this.#A(`two ${s2} entries for one entry`, o2), this.#h && s2.startsWith(`NextFile`) && this.#A(`${s2} entry after a PAX header`, o2), d2 > 0 && (this.#d = new Uint8Array(d2), this.#f = 0, this.#c = 4);
    else if (f2) this.#y = { ex: r };
    else return this.#O(o2, r);
  }
  #O(e2, t) {
    let n2 = e2.size;
    this.#h = this.#g = this.#_ = void 0;
    let r = this.#n(e2, t, this.#v);
    return !r.ignore && this.#t && !this.#t(r.path, r) && (r.ignore = true), n2 ? (this.#l = r, this.#c = r.ignore ? 3 : 2) : (this.#c = 1, this.position = this.offset, this.#C = !r.ignore), { type: `entry`, entry: r };
  }
  #k(e2, t, n2) {
    this.#h = this.#g = this.#_ = void 0;
    let r = n2 ? e2.size : 0;
    r && (this.#u = e2, this.#p = r, this.#m = 512 * Math.ceil(r / 512), this.#c = 3, this.#S = true), this.warn(`TAR_ENTRY_INVALID`, t, { header: e2 });
  }
  #A(e2, t) {
    throw this.#b = true, this.#i = this.#d = void 0, this.#r.length = 0, this.#s = 0, this.#c = 1, this.#w = 2, I(this.#e, `TAR_BAD_ARCHIVE`, e2, { header: t, recoverable: false });
  }
  #j(e2) {
    let t = this.#u, n2 = t.type;
    if (n2 === `NextFileHasLongPath`) {
      this.#g = or(e2);
      return;
    }
    if (n2 === `NextFileHasLongLinkpath`) {
      this.#_ = or(e2);
      return;
    }
    let r = n2 === `GlobalExtendedHeader`, i2;
    try {
      i2 = k.parseBytes(e2, r ? this.#v : void 0, r);
    } catch (e3) {
      this.#A(e3.message, t);
    }
    r ? ((i2.size !== void 0 || i2.path !== void 0 || i2.linkpath !== void 0) && this.#A(`size or path in a global PAX header`, t), ((i2.uname?.length ?? 0) > 256 || (i2.gname?.length ?? 0) > 256) && this.#A(`long uname or gname in a global PAX header`, t), this.#v = i2) : ((i2.path !== void 0 && this.#g !== void 0 || i2.linkpath !== void 0 && this.#_ !== void 0) && this.#A(`PAX name after a GNU long name`, t), this.#h = i2);
  }
};
var U = [`|`, `<`, `>`, `?`, `:`];
var di = U.map((e2) => String.fromCodePoint(61440 + Number(e2.codePointAt(0))));
var ea = new Map(U.map((e2, t) => [e2, di[t]]));
var ta = new Map(di.map((e2, t) => [e2, U[t]]));
var da = new TextEncoder();
var ec = 65536;
var tc = 4 * ec;

// src/npm-archive.mjs
function readNpm(bytes, { collect = false } = {}) {
  const { buffer: tar, engine } = (0, import_node_zlib2.gunzipSync)(bytes, { info: true, maxOutputLength: 128 * 1024 ** 2 });
  if (bytes.subarray(engine.bytesWritten).some(Boolean))
    throw new Error("Unexpected data after gzip stream");
  const parser = new z({ strict: true });
  parser.push(tar);
  parser.end();
  const reserve = namespace();
  const names = /* @__PURE__ */ new Set();
  const contents = /* @__PURE__ */ new Map();
  let chunks, event;
  while (event = parser.next()) {
    if (event.type === "end") break;
    if (event.type === "body" && chunks) chunks.push(event.data);
    if (event.type !== "entry") continue;
    const { path, type, size } = event.entry;
    const directory = type === "Directory";
    if (!directory && type !== "File" && type !== "OldFile")
      throw new Error("Unsupported tar entry type: " + type);
    if (!path.startsWith("package/") || path.includes("\uFFFD"))
      throw new Error("Invalid npm archive path");
    reserve(directory ? path.replace(/\/$/, "") : path, size, directory);
    chunks = void 0;
    if (directory) continue;
    const name = path.slice("package/".length);
    if (name === "package.json" && size > 1024 ** 2) throw new Error("package.json exceeds 1 MiB");
    names.add(name);
    if (collect || name === "package.json") {
      chunks = [];
      contents.set(name, chunks);
    }
  }
  const tail = tar.subarray(parser.position);
  if (tail.length < 1024 || tail.length % 512 || tail.some(Boolean))
    throw new Error("Invalid tar end blocks");
  if (!names.has("package.json")) throw new Error("Missing package/package.json");
  let manifest;
  try {
    const json = Buffer.concat(contents.get("package.json"));
    manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(json));
  } catch {
    throw new Error("Invalid UTF-8 JSON in package/package.json");
  }
  if (typeof manifest?.name !== "string" || !manifest.name.trim() || typeof manifest.version !== "string" || !manifest.version.trim())
    throw new Error("package.json requires a name and version");
  const result = { manifest, names };
  if (collect) result.files = new Map([...contents].map(([path, parts]) => [path, Buffer.concat(parts)]));
  return result;
}

// src/inspect.mjs
var MAX_ARCHIVE = 32 * 1024 * 1024;
async function inspect(file, { format: format2, required = [], collect = false, nodeIndex = false } = {}) {
  format2 ??= /\.tar\.gz$/i.test(file) ? "tgz" : (0, import_node_path2.extname)(file).slice(1).toLowerCase();
  if (!["tgz", "zip", "whl"].includes(format2))
    throw Error("Expected an npm .tgz, .tar.gz, .zip or .whl file.");
  if (!Array.isArray(required) || required.length > 512 || required.some(
    (path) => typeof path !== "string" || path.length > 1024 || /[\\:\x00-\x1f]/.test(path) || path.split("/").some((s2) => !s2 || s2 === "." || s2 === "..")
  ))
    throw Error("Use up to 512 exact relative file paths with forward slashes.");
  const info = await (0, import_promises2.lstat)(file);
  if (!info.isFile() || info.size > MAX_ARCHIVE) throw Error("Expected a regular archive up to 32 MiB.");
  let names, manifest, sha256, files;
  if (format2 === "tgz") {
    const bytes = await (0, import_promises2.readFile)(file);
    sha256 = (0, import_node_crypto3.createHash)("sha256").update(bytes).digest("hex");
    ({ names, manifest, files } = readNpm(bytes, { collect }));
  } else {
    sha256 = await hashFile(file);
    const tree = await snapshot(file, { asZip: true });
    names = new Set(tree.files.map((row) => row.path));
  }
  const end = await (0, import_promises2.lstat)(file);
  if (info.ino !== end.ino || info.size !== end.size || info.ctimeMs !== end.ctimeMs)
    throw Error("Candidate changed during inspection.");
  const main = nodeIndex && manifest && !manifest.exports && (manifest.main === void 0 ? "index" : typeof manifest.main === "string" && manifest.main.replace(/^\.\//, ""));
  let resolved;
  if (main && /^(?:[\w-]+\/)*[\w-]+$/.test(main) && !main.split("/").some((s2) => /^node_modules$/i.test(s2)) && !names.has(main)) {
    if (names.has(main + ".js")) resolved = main + ".js";
    else if (manifest.main && ![".json", ".node", "/package.json"].some((s2) => names.has(main + s2)) && names.has(main + "/index.js"))
      resolved = main + "/index.js";
  }
  const { targets, skipped } = declarations(resolved ? { ...manifest, main: resolved } : manifest ?? {}, names);
  if (resolved) {
    const fields = targets.find((t) => t.path === resolved).fields;
    fields[fields.indexOf("main")] = "Node " + resolved + " fallback";
  }
  const byPath = new Map(targets.map(({ path, fields }) => [path, fields]));
  for (const path of new Set(required)) {
    if (!byPath.has(path)) byPath.set(path, []);
    byPath.get(path).push("required");
  }
  const results = [...byPath.keys()].sort().map((path) => ({
    path,
    fields: byPath.get(path),
    present: names.has(path)
  }));
  const verdict = results.some((row) => !row.present) ? "MISSING" : !results.length || skipped.length ? "UNVERIFIED" : "PRESENT";
  return {
    schema: "proofship.inspection.v1",
    verdict,
    format: format2,
    sha256,
    package: manifest ? { name: manifest.name, version: manifest.version } : null,
    fileCount: names.size,
    ...files && { npm: { manifest, files } },
    targets: results,
    skipped
  };
}

// src/scenarios.mjs
var import_node_util5 = require("node:util");

// node_modules/acorn/dist/acorn.mjs
var astralIdentifierCodes = [509, 0, 227, 0, 150, 4, 294, 9, 1368, 2, 2, 1, 6, 3, 41, 2, 5, 0, 166, 1, 574, 3, 9, 9, 7, 9, 32, 4, 318, 1, 80, 3, 71, 10, 50, 3, 123, 2, 54, 14, 32, 10, 3, 1, 11, 3, 46, 10, 8, 0, 46, 9, 7, 2, 37, 13, 2, 9, 6, 1, 45, 0, 13, 2, 49, 13, 9, 3, 2, 11, 83, 11, 7, 0, 3, 0, 158, 11, 6, 9, 7, 3, 56, 1, 2, 6, 3, 1, 3, 2, 10, 0, 11, 1, 3, 6, 4, 4, 68, 8, 2, 0, 3, 0, 2, 3, 2, 4, 2, 0, 15, 1, 83, 17, 10, 9, 5, 0, 82, 19, 13, 9, 214, 6, 3, 8, 28, 1, 83, 16, 16, 9, 82, 12, 9, 9, 7, 19, 58, 14, 5, 9, 243, 14, 166, 9, 71, 5, 2, 1, 3, 3, 2, 0, 2, 1, 13, 9, 120, 6, 3, 6, 4, 0, 29, 9, 41, 6, 2, 3, 9, 0, 10, 10, 47, 15, 343, 9, 54, 7, 2, 7, 17, 9, 57, 21, 2, 13, 123, 5, 4, 0, 2, 1, 2, 6, 2, 0, 9, 9, 49, 4, 2, 1, 2, 4, 9, 9, 330, 3, 10, 1, 2, 0, 49, 6, 4, 4, 14, 10, 5350, 0, 7, 14, 11465, 27, 2343, 9, 87, 9, 39, 4, 60, 6, 26, 9, 535, 9, 470, 0, 2, 54, 8, 3, 82, 0, 12, 1, 19628, 1, 4178, 9, 519, 45, 3, 22, 543, 4, 4, 5, 9, 7, 3, 6, 31, 3, 149, 2, 1418, 49, 513, 54, 5, 49, 9, 0, 15, 0, 23, 4, 2, 14, 1361, 6, 2, 16, 3, 6, 2, 1, 2, 4, 101, 0, 161, 6, 10, 9, 357, 0, 62, 13, 499, 13, 245, 1, 2, 9, 726, 6, 110, 6, 6, 9, 4759, 9, 787719, 239];
var astralIdentifierStartCodes = [0, 11, 2, 25, 2, 18, 2, 1, 2, 14, 3, 13, 35, 122, 70, 52, 268, 28, 4, 48, 48, 31, 14, 29, 6, 37, 11, 29, 3, 35, 5, 7, 2, 4, 43, 157, 19, 35, 5, 35, 5, 39, 9, 51, 13, 10, 2, 14, 2, 6, 2, 1, 2, 10, 2, 14, 2, 6, 2, 1, 4, 51, 13, 310, 10, 21, 11, 7, 25, 5, 2, 41, 2, 8, 70, 5, 3, 0, 2, 43, 2, 1, 4, 0, 3, 22, 11, 22, 10, 30, 66, 18, 2, 1, 11, 21, 11, 25, 71, 55, 7, 1, 65, 0, 16, 3, 2, 2, 2, 28, 43, 28, 4, 28, 36, 7, 2, 27, 28, 53, 11, 21, 11, 18, 14, 17, 111, 72, 56, 50, 14, 50, 14, 35, 39, 27, 10, 22, 251, 41, 7, 1, 17, 2, 60, 28, 11, 0, 9, 21, 43, 17, 47, 20, 28, 22, 13, 52, 58, 1, 3, 0, 14, 44, 33, 24, 27, 35, 30, 0, 3, 0, 9, 34, 4, 0, 13, 47, 15, 3, 22, 0, 2, 0, 36, 17, 2, 24, 20, 1, 64, 6, 2, 0, 2, 3, 2, 14, 2, 9, 8, 46, 39, 7, 3, 1, 3, 21, 2, 6, 2, 1, 2, 4, 4, 0, 19, 0, 13, 4, 31, 9, 2, 0, 3, 0, 2, 37, 2, 0, 26, 0, 2, 0, 45, 52, 19, 3, 21, 2, 31, 47, 21, 1, 2, 0, 185, 46, 42, 3, 37, 47, 21, 0, 60, 42, 14, 0, 72, 26, 38, 6, 186, 43, 117, 63, 32, 7, 3, 0, 3, 7, 2, 1, 2, 23, 16, 0, 2, 0, 95, 7, 3, 38, 17, 0, 2, 0, 29, 0, 11, 39, 8, 0, 22, 0, 12, 45, 20, 0, 19, 72, 200, 32, 32, 8, 2, 36, 18, 0, 50, 29, 113, 6, 2, 1, 2, 37, 22, 0, 26, 5, 2, 1, 2, 31, 15, 0, 328, 18, 16, 0, 2, 12, 2, 33, 125, 0, 80, 921, 103, 110, 18, 195, 2637, 96, 16, 1071, 18, 5, 26, 3994, 6, 582, 6842, 29, 1763, 568, 8, 30, 18, 78, 18, 29, 19, 47, 17, 3, 32, 20, 6, 18, 433, 44, 212, 63, 129, 74, 6, 0, 67, 12, 65, 1, 2, 0, 29, 6135, 9, 1237, 42, 9, 8936, 3, 2, 6, 2, 1, 2, 290, 16, 0, 30, 2, 3, 0, 15, 3, 9, 395, 2309, 106, 6, 12, 4, 8, 8, 9, 5991, 84, 2, 70, 2, 1, 3, 0, 3, 1, 3, 3, 2, 11, 2, 0, 2, 6, 2, 64, 2, 3, 3, 7, 2, 6, 2, 27, 2, 3, 2, 4, 2, 0, 4, 6, 2, 339, 3, 24, 2, 24, 2, 30, 2, 24, 2, 30, 2, 24, 2, 30, 2, 24, 2, 30, 2, 24, 2, 7, 1845, 30, 7, 5, 262, 61, 147, 44, 11, 6, 17, 0, 322, 29, 19, 43, 485, 27, 229, 29, 3, 0, 496, 6, 2, 3, 2, 1, 2, 14, 2, 196, 60, 67, 8, 0, 1205, 3, 2, 26, 2, 1, 2, 0, 3, 0, 2, 9, 2, 3, 2, 0, 2, 0, 7, 0, 5, 0, 2, 0, 2, 0, 2, 2, 2, 1, 2, 0, 3, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 1, 2, 0, 3, 3, 2, 6, 2, 3, 2, 3, 2, 0, 2, 9, 2, 16, 6, 2, 2, 4, 2, 16, 4421, 42719, 33, 4153, 7, 221, 3, 5761, 15, 7472, 16, 621, 2467, 541, 1507, 4938, 6, 4191];
var nonASCIIidentifierChars = "\u200C\u200D\xB7\u0300-\u036F\u0387\u0483-\u0487\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u0610-\u061A\u064B-\u0669\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u06F0-\u06F9\u0711\u0730-\u074A\u07A6-\u07B0\u07C0-\u07C9\u07EB-\u07F3\u07FD\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u082D\u0859-\u085B\u0897-\u089F\u08CA-\u08E1\u08E3-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962\u0963\u0966-\u096F\u0981-\u0983\u09BC\u09BE-\u09C4\u09C7\u09C8\u09CB-\u09CD\u09D7\u09E2\u09E3\u09E6-\u09EF\u09FE\u0A01-\u0A03\u0A3C\u0A3E-\u0A42\u0A47\u0A48\u0A4B-\u0A4D\u0A51\u0A66-\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0AC5\u0AC7-\u0AC9\u0ACB-\u0ACD\u0AE2\u0AE3\u0AE6-\u0AEF\u0AFA-\u0AFF\u0B01-\u0B03\u0B3C\u0B3E-\u0B44\u0B47\u0B48\u0B4B-\u0B4D\u0B55-\u0B57\u0B62\u0B63\u0B66-\u0B6F\u0B82\u0BBE-\u0BC2\u0BC6-\u0BC8\u0BCA-\u0BCD\u0BD7\u0BE6-\u0BEF\u0C00-\u0C04\u0C3C\u0C3E-\u0C44\u0C46-\u0C48\u0C4A-\u0C4D\u0C55\u0C56\u0C62\u0C63\u0C66-\u0C6F\u0C81-\u0C83\u0CBC\u0CBE-\u0CC4\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5\u0CD6\u0CE2\u0CE3\u0CE6-\u0CEF\u0CF3\u0D00-\u0D03\u0D3B\u0D3C\u0D3E-\u0D44\u0D46-\u0D48\u0D4A-\u0D4D\u0D57\u0D62\u0D63\u0D66-\u0D6F\u0D81-\u0D83\u0DCA\u0DCF-\u0DD4\u0DD6\u0DD8-\u0DDF\u0DE6-\u0DEF\u0DF2\u0DF3\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0E50-\u0E59\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0ED0-\u0ED9\u0F18\u0F19\u0F20-\u0F29\u0F35\u0F37\u0F39\u0F3E\u0F3F\u0F71-\u0F84\u0F86\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102B-\u103E\u1040-\u1049\u1056-\u1059\u105E-\u1060\u1062-\u1064\u1067-\u106D\u1071-\u1074\u1082-\u108D\u108F-\u109D\u135D-\u135F\u1369-\u1371\u1712-\u1715\u1732-\u1734\u1752\u1753\u1772\u1773\u17B4-\u17D3\u17DD\u17E0-\u17E9\u180B-\u180D\u180F-\u1819\u18A9\u1920-\u192B\u1930-\u193B\u1946-\u194F\u19D0-\u19DA\u1A17-\u1A1B\u1A55-\u1A5E\u1A60-\u1A7C\u1A7F-\u1A89\u1A90-\u1A99\u1AB0-\u1ABD\u1ABF-\u1ACE\u1B00-\u1B04\u1B34-\u1B44\u1B50-\u1B59\u1B6B-\u1B73\u1B80-\u1B82\u1BA1-\u1BAD\u1BB0-\u1BB9\u1BE6-\u1BF3\u1C24-\u1C37\u1C40-\u1C49\u1C50-\u1C59\u1CD0-\u1CD2\u1CD4-\u1CE8\u1CED\u1CF4\u1CF7-\u1CF9\u1DC0-\u1DFF\u200C\u200D\u203F\u2040\u2054\u20D0-\u20DC\u20E1\u20E5-\u20F0\u2CEF-\u2CF1\u2D7F\u2DE0-\u2DFF\u302A-\u302F\u3099\u309A\u30FB\uA620-\uA629\uA66F\uA674-\uA67D\uA69E\uA69F\uA6F0\uA6F1\uA802\uA806\uA80B\uA823-\uA827\uA82C\uA880\uA881\uA8B4-\uA8C5\uA8D0-\uA8D9\uA8E0-\uA8F1\uA8FF-\uA909\uA926-\uA92D\uA947-\uA953\uA980-\uA983\uA9B3-\uA9C0\uA9D0-\uA9D9\uA9E5\uA9F0-\uA9F9\uAA29-\uAA36\uAA43\uAA4C\uAA4D\uAA50-\uAA59\uAA7B-\uAA7D\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAEB-\uAAEF\uAAF5\uAAF6\uABE3-\uABEA\uABEC\uABED\uABF0-\uABF9\uFB1E\uFE00-\uFE0F\uFE20-\uFE2F\uFE33\uFE34\uFE4D-\uFE4F\uFF10-\uFF19\uFF3F\uFF65";
var nonASCIIidentifierStartChars = "\xAA\xB5\xBA\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0370-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u048A-\u052F\u0531-\u0556\u0559\u0560-\u0588\u05D0-\u05EA\u05EF-\u05F2\u0620-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06E5\u06E6\u06EE\u06EF\u06FA-\u06FC\u06FF\u0710\u0712-\u072F\u074D-\u07A5\u07B1\u07CA-\u07EA\u07F4\u07F5\u07FA\u0800-\u0815\u081A\u0824\u0828\u0840-\u0858\u0860-\u086A\u0870-\u0887\u0889-\u088E\u08A0-\u08C9\u0904-\u0939\u093D\u0950\u0958-\u0961\u0971-\u0980\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BD\u09CE\u09DC\u09DD\u09DF-\u09E1\u09F0\u09F1\u09FC\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A59-\u0A5C\u0A5E\u0A72-\u0A74\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABD\u0AD0\u0AE0\u0AE1\u0AF9\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3D\u0B5C\u0B5D\u0B5F-\u0B61\u0B71\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BD0\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D\u0C58-\u0C5A\u0C5D\u0C60\u0C61\u0C80\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBD\u0CDD\u0CDE\u0CE0\u0CE1\u0CF1\u0CF2\u0D04-\u0D0C\u0D0E-\u0D10\u0D12-\u0D3A\u0D3D\u0D4E\u0D54-\u0D56\u0D5F-\u0D61\u0D7A-\u0D7F\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E81\u0E82\u0E84\u0E86-\u0E8A\u0E8C-\u0EA3\u0EA5\u0EA7-\u0EB0\u0EB2\u0EB3\u0EBD\u0EC0-\u0EC4\u0EC6\u0EDC-\u0EDF\u0F00\u0F40-\u0F47\u0F49-\u0F6C\u0F88-\u0F8C\u1000-\u102A\u103F\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16EE-\u16F8\u1700-\u1711\u171F-\u1731\u1740-\u1751\u1760-\u176C\u176E-\u1770\u1780-\u17B3\u17D7\u17DC\u1820-\u1878\u1880-\u18A8\u18AA\u18B0-\u18F5\u1900-\u191E\u1950-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u1A00-\u1A16\u1A20-\u1A54\u1AA7\u1B05-\u1B33\u1B45-\u1B4C\u1B83-\u1BA0\u1BAE\u1BAF\u1BBA-\u1BE5\u1C00-\u1C23\u1C4D-\u1C4F\u1C5A-\u1C7D\u1C80-\u1C8A\u1C90-\u1CBA\u1CBD-\u1CBF\u1CE9-\u1CEC\u1CEE-\u1CF3\u1CF5\u1CF6\u1CFA\u1D00-\u1DBF\u1E00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2071\u207F\u2090-\u209C\u2102\u2107\u210A-\u2113\u2115\u2118-\u211D\u2124\u2126\u2128\u212A-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2160-\u2188\u2C00-\u2CE4\u2CEB-\u2CEE\u2CF2\u2CF3\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D80-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u3005-\u3007\u3021-\u3029\u3031-\u3035\u3038-\u303C\u3041-\u3096\u309B-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312F\u3131-\u318E\u31A0-\u31BF\u31F0-\u31FF\u3400-\u4DBF\u4E00-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA61F\uA62A\uA62B\uA640-\uA66E\uA67F-\uA69D\uA6A0-\uA6EF\uA717-\uA71F\uA722-\uA788\uA78B-\uA7CD\uA7D0\uA7D1\uA7D3\uA7D5-\uA7DC\uA7F2-\uA801\uA803-\uA805\uA807-\uA80A\uA80C-\uA822\uA840-\uA873\uA882-\uA8B3\uA8F2-\uA8F7\uA8FB\uA8FD\uA8FE\uA90A-\uA925\uA930-\uA946\uA960-\uA97C\uA984-\uA9B2\uA9CF\uA9E0-\uA9E4\uA9E6-\uA9EF\uA9FA-\uA9FE\uAA00-\uAA28\uAA40-\uAA42\uAA44-\uAA4B\uAA60-\uAA76\uAA7A\uAA7E-\uAAAF\uAAB1\uAAB5\uAAB6\uAAB9-\uAABD\uAAC0\uAAC2\uAADB-\uAADD\uAAE0-\uAAEA\uAAF2-\uAAF4\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB69\uAB70-\uABE2\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE70-\uFE74\uFE76-\uFEFC\uFF21-\uFF3A\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC";
var reservedWords = {
  3: "abstract boolean byte char class double enum export extends final float goto implements import int interface long native package private protected public short static super synchronized throws transient volatile",
  5: "class enum extends super const export import",
  6: "enum",
  strict: "implements interface let package private protected public static yield",
  strictBind: "eval arguments"
};
var ecma5AndLessKeywords = "break case catch continue debugger default do else finally for function if return switch throw try var while with null true false instanceof typeof void delete new in this";
var keywords$1 = {
  5: ecma5AndLessKeywords,
  "5module": ecma5AndLessKeywords + " export import",
  6: ecma5AndLessKeywords + " const class extends export import super"
};
var keywordRelationalOperator = /^in(stanceof)?$/;
var nonASCIIidentifierStart = new RegExp("[" + nonASCIIidentifierStartChars + "]");
var nonASCIIidentifier = new RegExp("[" + nonASCIIidentifierStartChars + nonASCIIidentifierChars + "]");
function isInAstralSet(code, set) {
  var pos = 65536;
  for (var i2 = 0; i2 < set.length; i2 += 2) {
    pos += set[i2];
    if (pos > code) {
      return false;
    }
    pos += set[i2 + 1];
    if (pos >= code) {
      return true;
    }
  }
  return false;
}
function isIdentifierStart(code, astral) {
  if (code < 65) {
    return code === 36;
  }
  if (code < 91) {
    return true;
  }
  if (code < 97) {
    return code === 95;
  }
  if (code < 123) {
    return true;
  }
  if (code <= 65535) {
    return code >= 170 && nonASCIIidentifierStart.test(String.fromCharCode(code));
  }
  if (astral === false) {
    return false;
  }
  return isInAstralSet(code, astralIdentifierStartCodes);
}
function isIdentifierChar(code, astral) {
  if (code < 48) {
    return code === 36;
  }
  if (code < 58) {
    return true;
  }
  if (code < 65) {
    return false;
  }
  if (code < 91) {
    return true;
  }
  if (code < 97) {
    return code === 95;
  }
  if (code < 123) {
    return true;
  }
  if (code <= 65535) {
    return code >= 170 && nonASCIIidentifier.test(String.fromCharCode(code));
  }
  if (astral === false) {
    return false;
  }
  return isInAstralSet(code, astralIdentifierStartCodes) || isInAstralSet(code, astralIdentifierCodes);
}
var TokenType = function TokenType2(label, conf) {
  if (conf === void 0) conf = {};
  this.label = label;
  this.keyword = conf.keyword;
  this.beforeExpr = !!conf.beforeExpr;
  this.startsExpr = !!conf.startsExpr;
  this.isLoop = !!conf.isLoop;
  this.isAssign = !!conf.isAssign;
  this.prefix = !!conf.prefix;
  this.postfix = !!conf.postfix;
  this.binop = conf.binop || null;
  this.updateContext = null;
};
function binop(name, prec) {
  return new TokenType(name, { beforeExpr: true, binop: prec });
}
var beforeExpr = { beforeExpr: true };
var startsExpr = { startsExpr: true };
var keywords = {};
function kw(name, options3) {
  if (options3 === void 0) options3 = {};
  options3.keyword = name;
  return keywords[name] = new TokenType(name, options3);
}
var types$1 = {
  num: new TokenType("num", startsExpr),
  regexp: new TokenType("regexp", startsExpr),
  string: new TokenType("string", startsExpr),
  name: new TokenType("name", startsExpr),
  privateId: new TokenType("privateId", startsExpr),
  eof: new TokenType("eof"),
  // Punctuation token types.
  bracketL: new TokenType("[", { beforeExpr: true, startsExpr: true }),
  bracketR: new TokenType("]"),
  braceL: new TokenType("{", { beforeExpr: true, startsExpr: true }),
  braceR: new TokenType("}"),
  parenL: new TokenType("(", { beforeExpr: true, startsExpr: true }),
  parenR: new TokenType(")"),
  comma: new TokenType(",", beforeExpr),
  semi: new TokenType(";", beforeExpr),
  colon: new TokenType(":", beforeExpr),
  dot: new TokenType("."),
  question: new TokenType("?", beforeExpr),
  questionDot: new TokenType("?."),
  arrow: new TokenType("=>", beforeExpr),
  template: new TokenType("template"),
  invalidTemplate: new TokenType("invalidTemplate"),
  ellipsis: new TokenType("...", beforeExpr),
  backQuote: new TokenType("`", startsExpr),
  dollarBraceL: new TokenType("${", { beforeExpr: true, startsExpr: true }),
  // Operators. These carry several kinds of properties to help the
  // parser use them properly (the presence of these properties is
  // what categorizes them as operators).
  //
  // `binop`, when present, specifies that this operator is a binary
  // operator, and will refer to its precedence.
  //
  // `prefix` and `postfix` mark the operator as a prefix or postfix
  // unary operator.
  //
  // `isAssign` marks all of `=`, `+=`, `-=` etcetera, which act as
  // binary operators with a very low precedence, that should result
  // in AssignmentExpression nodes.
  eq: new TokenType("=", { beforeExpr: true, isAssign: true }),
  assign: new TokenType("_=", { beforeExpr: true, isAssign: true }),
  incDec: new TokenType("++/--", { prefix: true, postfix: true, startsExpr: true }),
  prefix: new TokenType("!/~", { beforeExpr: true, prefix: true, startsExpr: true }),
  logicalOR: binop("||", 1),
  logicalAND: binop("&&", 2),
  bitwiseOR: binop("|", 3),
  bitwiseXOR: binop("^", 4),
  bitwiseAND: binop("&", 5),
  equality: binop("==/!=/===/!==", 6),
  relational: binop("</>/<=/>=", 7),
  bitShift: binop("<</>>/>>>", 8),
  plusMin: new TokenType("+/-", { beforeExpr: true, binop: 9, prefix: true, startsExpr: true }),
  modulo: binop("%", 10),
  star: binop("*", 10),
  slash: binop("/", 10),
  starstar: new TokenType("**", { beforeExpr: true }),
  coalesce: binop("??", 1),
  // Keyword token types.
  _break: kw("break"),
  _case: kw("case", beforeExpr),
  _catch: kw("catch"),
  _continue: kw("continue"),
  _debugger: kw("debugger"),
  _default: kw("default", beforeExpr),
  _do: kw("do", { isLoop: true, beforeExpr: true }),
  _else: kw("else", beforeExpr),
  _finally: kw("finally"),
  _for: kw("for", { isLoop: true }),
  _function: kw("function", startsExpr),
  _if: kw("if"),
  _return: kw("return", beforeExpr),
  _switch: kw("switch"),
  _throw: kw("throw", beforeExpr),
  _try: kw("try"),
  _var: kw("var"),
  _const: kw("const"),
  _while: kw("while", { isLoop: true }),
  _with: kw("with"),
  _new: kw("new", { beforeExpr: true, startsExpr: true }),
  _this: kw("this", startsExpr),
  _super: kw("super", startsExpr),
  _class: kw("class", startsExpr),
  _extends: kw("extends", beforeExpr),
  _export: kw("export"),
  _import: kw("import", startsExpr),
  _null: kw("null", startsExpr),
  _true: kw("true", startsExpr),
  _false: kw("false", startsExpr),
  _in: kw("in", { beforeExpr: true, binop: 7 }),
  _instanceof: kw("instanceof", { beforeExpr: true, binop: 7 }),
  _typeof: kw("typeof", { beforeExpr: true, prefix: true, startsExpr: true }),
  _void: kw("void", { beforeExpr: true, prefix: true, startsExpr: true }),
  _delete: kw("delete", { beforeExpr: true, prefix: true, startsExpr: true })
};
var lineBreak = /\r\n?|\n|\u2028|\u2029/;
var lineBreakG = new RegExp(lineBreak.source, "g");
function isNewLine(code) {
  return code === 10 || code === 13 || code === 8232 || code === 8233;
}
function nextLineBreak(code, from, end) {
  if (end === void 0) end = code.length;
  for (var i2 = from; i2 < end; i2++) {
    var next = code.charCodeAt(i2);
    if (isNewLine(next)) {
      return i2 < end - 1 && next === 13 && code.charCodeAt(i2 + 1) === 10 ? i2 + 2 : i2 + 1;
    }
  }
  return -1;
}
var nonASCIIwhitespace = /[\u1680\u2000-\u200a\u202f\u205f\u3000\ufeff]/;
var skipWhiteSpace = /(?:\s|\/\/.*|\/\*[^]*?\*\/)*/g;
var ref = Object.prototype;
var hasOwnProperty = ref.hasOwnProperty;
var toString = ref.toString;
var hasOwn = Object.hasOwn || (function(obj, propName) {
  return hasOwnProperty.call(obj, propName);
});
var isArray = Array.isArray || (function(obj) {
  return toString.call(obj) === "[object Array]";
});
var regexpCache = /* @__PURE__ */ Object.create(null);
function wordsRegexp(words2) {
  return regexpCache[words2] || (regexpCache[words2] = new RegExp("^(?:" + words2.replace(/ /g, "|") + ")$"));
}
function codePointToString(code) {
  if (code <= 65535) {
    return String.fromCharCode(code);
  }
  code -= 65536;
  return String.fromCharCode((code >> 10) + 55296, (code & 1023) + 56320);
}
var loneSurrogate = /(?:[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF])/;
var Position = function Position2(line, col) {
  this.line = line;
  this.column = col;
};
Position.prototype.offset = function offset(n2) {
  return new Position(this.line, this.column + n2);
};
var SourceLocation = function SourceLocation2(p2, start, end) {
  this.start = start;
  this.end = end;
  if (p2.sourceFile !== null) {
    this.source = p2.sourceFile;
  }
};
function getLineInfo(input, offset2) {
  for (var line = 1, cur = 0; ; ) {
    var nextBreak = nextLineBreak(input, cur, offset2);
    if (nextBreak < 0) {
      return new Position(line, offset2 - cur);
    }
    ++line;
    cur = nextBreak;
  }
}
var defaultOptions = {
  // `ecmaVersion` indicates the ECMAScript version to parse. Must be
  // either 3, 5, 6 (or 2015), 7 (2016), 8 (2017), 9 (2018), 10
  // (2019), 11 (2020), 12 (2021), 13 (2022), 14 (2023), or `"latest"`
  // (the latest version the library supports). This influences
  // support for strict mode, the set of reserved words, and support
  // for new syntax features.
  ecmaVersion: null,
  // `sourceType` indicates the mode the code should be parsed in.
  // Can be either `"script"` or `"module"`. This influences global
  // strict mode and parsing of `import` and `export` declarations.
  sourceType: "script",
  // `onInsertedSemicolon` can be a callback that will be called when
  // a semicolon is automatically inserted. It will be passed the
  // position of the inserted semicolon as an offset, and if
  // `locations` is enabled, it is given the location as a `{line,
  // column}` object as second argument.
  onInsertedSemicolon: null,
  // `onTrailingComma` is similar to `onInsertedSemicolon`, but for
  // trailing commas.
  onTrailingComma: null,
  // By default, reserved words are only enforced if ecmaVersion >= 5.
  // Set `allowReserved` to a boolean value to explicitly turn this on
  // an off. When this option has the value "never", reserved words
  // and keywords can also not be used as property names.
  allowReserved: null,
  // When enabled, a return at the top level is not considered an
  // error.
  allowReturnOutsideFunction: false,
  // When enabled, import/export statements are not constrained to
  // appearing at the top of the program, and an import.meta expression
  // in a script isn't considered an error.
  allowImportExportEverywhere: false,
  // By default, await identifiers are allowed to appear at the top-level scope only if ecmaVersion >= 2022.
  // When enabled, await identifiers are allowed to appear at the top-level scope,
  // but they are still not allowed in non-async functions.
  allowAwaitOutsideFunction: null,
  // When enabled, super identifiers are not constrained to
  // appearing in methods and do not raise an error when they appear elsewhere.
  allowSuperOutsideMethod: null,
  // When enabled, hashbang directive in the beginning of file is
  // allowed and treated as a line comment. Enabled by default when
  // `ecmaVersion` >= 2023.
  allowHashBang: false,
  // By default, the parser will verify that private properties are
  // only used in places where they are valid and have been declared.
  // Set this to false to turn such checks off.
  checkPrivateFields: true,
  // When `locations` is on, `loc` properties holding objects with
  // `start` and `end` properties in `{line, column}` form (with
  // line being 1-based and column 0-based) will be attached to the
  // nodes.
  locations: false,
  // A function can be passed as `onToken` option, which will
  // cause Acorn to call that function with object in the same
  // format as tokens returned from `tokenizer().getToken()`. Note
  // that you are not allowed to call the parser from the
  // callback—that will corrupt its internal state.
  onToken: null,
  // A function can be passed as `onComment` option, which will
  // cause Acorn to call that function with `(block, text, start,
  // end)` parameters whenever a comment is skipped. `block` is a
  // boolean indicating whether this is a block (`/* */`) comment,
  // `text` is the content of the comment, and `start` and `end` are
  // character offsets that denote the start and end of the comment.
  // When the `locations` option is on, two more parameters are
  // passed, the full `{line, column}` locations of the start and
  // end of the comments. Note that you are not allowed to call the
  // parser from the callback—that will corrupt its internal state.
  // When this option has an array as value, objects representing the
  // comments are pushed to it.
  onComment: null,
  // Nodes have their start and end characters offsets recorded in
  // `start` and `end` properties (directly on the node, rather than
  // the `loc` object, which holds line/column data. To also add a
  // [semi-standardized][range] `range` property holding a `[start,
  // end]` array with the same numbers, set the `ranges` option to
  // `true`.
  //
  // [range]: https://bugzilla.mozilla.org/show_bug.cgi?id=745678
  ranges: false,
  // It is possible to parse multiple files into a single AST by
  // passing the tree produced by parsing the first file as
  // `program` option in subsequent parses. This will add the
  // toplevel forms of the parsed file to the `Program` (top) node
  // of an existing parse tree.
  program: null,
  // When `locations` is on, you can pass this to record the source
  // file in every node's `loc` object.
  sourceFile: null,
  // This value, if given, is stored in every node, whether
  // `locations` is on or off.
  directSourceFile: null,
  // When enabled, parenthesized expressions are represented by
  // (non-standard) ParenthesizedExpression nodes
  preserveParens: false
};
var warnedAboutEcmaVersion = false;
function getOptions(opts) {
  var options3 = {};
  for (var opt in defaultOptions) {
    options3[opt] = opts && hasOwn(opts, opt) ? opts[opt] : defaultOptions[opt];
  }
  if (options3.ecmaVersion === "latest") {
    options3.ecmaVersion = 1e8;
  } else if (options3.ecmaVersion == null) {
    if (!warnedAboutEcmaVersion && typeof console === "object" && console.warn) {
      warnedAboutEcmaVersion = true;
      console.warn("Since Acorn 8.0.0, options.ecmaVersion is required.\nDefaulting to 2020, but this will stop working in the future.");
    }
    options3.ecmaVersion = 11;
  } else if (options3.ecmaVersion >= 2015) {
    options3.ecmaVersion -= 2009;
  }
  if (options3.allowReserved == null) {
    options3.allowReserved = options3.ecmaVersion < 5;
  }
  if (!opts || opts.allowHashBang == null) {
    options3.allowHashBang = options3.ecmaVersion >= 14;
  }
  if (isArray(options3.onToken)) {
    var tokens = options3.onToken;
    options3.onToken = function(token) {
      return tokens.push(token);
    };
  }
  if (isArray(options3.onComment)) {
    options3.onComment = pushComment(options3, options3.onComment);
  }
  return options3;
}
function pushComment(options3, array) {
  return function(block, text, start, end, startLoc, endLoc) {
    var comment = {
      type: block ? "Block" : "Line",
      value: text,
      start,
      end
    };
    if (options3.locations) {
      comment.loc = new SourceLocation(this, startLoc, endLoc);
    }
    if (options3.ranges) {
      comment.range = [start, end];
    }
    array.push(comment);
  };
}
var SCOPE_TOP = 1;
var SCOPE_FUNCTION = 2;
var SCOPE_ASYNC = 4;
var SCOPE_GENERATOR = 8;
var SCOPE_ARROW = 16;
var SCOPE_SIMPLE_CATCH = 32;
var SCOPE_SUPER = 64;
var SCOPE_DIRECT_SUPER = 128;
var SCOPE_CLASS_STATIC_BLOCK = 256;
var SCOPE_CLASS_FIELD_INIT = 512;
var SCOPE_VAR = SCOPE_TOP | SCOPE_FUNCTION | SCOPE_CLASS_STATIC_BLOCK;
function functionFlags(async, generator) {
  return SCOPE_FUNCTION | (async ? SCOPE_ASYNC : 0) | (generator ? SCOPE_GENERATOR : 0);
}
var BIND_NONE = 0;
var BIND_VAR = 1;
var BIND_LEXICAL = 2;
var BIND_FUNCTION = 3;
var BIND_SIMPLE_CATCH = 4;
var BIND_OUTSIDE = 5;
var Parser = function Parser2(options3, input, startPos) {
  this.options = options3 = getOptions(options3);
  this.sourceFile = options3.sourceFile;
  this.keywords = wordsRegexp(keywords$1[options3.ecmaVersion >= 6 ? 6 : options3.sourceType === "module" ? "5module" : 5]);
  var reserved = "";
  if (options3.allowReserved !== true) {
    reserved = reservedWords[options3.ecmaVersion >= 6 ? 6 : options3.ecmaVersion === 5 ? 5 : 3];
    if (options3.sourceType === "module") {
      reserved += " await";
    }
  }
  this.reservedWords = wordsRegexp(reserved);
  var reservedStrict = (reserved ? reserved + " " : "") + reservedWords.strict;
  this.reservedWordsStrict = wordsRegexp(reservedStrict);
  this.reservedWordsStrictBind = wordsRegexp(reservedStrict + " " + reservedWords.strictBind);
  this.input = String(input);
  this.containsEsc = false;
  if (startPos) {
    this.pos = startPos;
    this.lineStart = this.input.lastIndexOf("\n", startPos - 1) + 1;
    this.curLine = this.input.slice(0, this.lineStart).split(lineBreak).length;
  } else {
    this.pos = this.lineStart = 0;
    this.curLine = 1;
  }
  this.type = types$1.eof;
  this.value = null;
  this.start = this.end = this.pos;
  this.startLoc = this.endLoc = this.curPosition();
  this.lastTokEndLoc = this.lastTokStartLoc = null;
  this.lastTokStart = this.lastTokEnd = this.pos;
  this.context = this.initialContext();
  this.exprAllowed = true;
  this.inModule = options3.sourceType === "module";
  this.strict = this.inModule || this.strictDirective(this.pos);
  this.potentialArrowAt = -1;
  this.potentialArrowInForAwait = false;
  this.yieldPos = this.awaitPos = this.awaitIdentPos = 0;
  this.labels = [];
  this.undefinedExports = /* @__PURE__ */ Object.create(null);
  if (this.pos === 0 && options3.allowHashBang && this.input.slice(0, 2) === "#!") {
    this.skipLineComment(2);
  }
  this.scopeStack = [];
  this.enterScope(SCOPE_TOP);
  this.regexpState = null;
  this.privateNameStack = [];
};
var prototypeAccessors = { inFunction: { configurable: true }, inGenerator: { configurable: true }, inAsync: { configurable: true }, canAwait: { configurable: true }, allowSuper: { configurable: true }, allowDirectSuper: { configurable: true }, treatFunctionsAsVar: { configurable: true }, allowNewDotTarget: { configurable: true }, inClassStaticBlock: { configurable: true } };
Parser.prototype.parse = function parse() {
  var node = this.options.program || this.startNode();
  this.nextToken();
  return this.parseTopLevel(node);
};
prototypeAccessors.inFunction.get = function() {
  return (this.currentVarScope().flags & SCOPE_FUNCTION) > 0;
};
prototypeAccessors.inGenerator.get = function() {
  return (this.currentVarScope().flags & SCOPE_GENERATOR) > 0;
};
prototypeAccessors.inAsync.get = function() {
  return (this.currentVarScope().flags & SCOPE_ASYNC) > 0;
};
prototypeAccessors.canAwait.get = function() {
  for (var i2 = this.scopeStack.length - 1; i2 >= 0; i2--) {
    var ref2 = this.scopeStack[i2];
    var flags = ref2.flags;
    if (flags & (SCOPE_CLASS_STATIC_BLOCK | SCOPE_CLASS_FIELD_INIT)) {
      return false;
    }
    if (flags & SCOPE_FUNCTION) {
      return (flags & SCOPE_ASYNC) > 0;
    }
  }
  return this.inModule && this.options.ecmaVersion >= 13 || this.options.allowAwaitOutsideFunction;
};
prototypeAccessors.allowSuper.get = function() {
  var ref2 = this.currentThisScope();
  var flags = ref2.flags;
  return (flags & SCOPE_SUPER) > 0 || this.options.allowSuperOutsideMethod;
};
prototypeAccessors.allowDirectSuper.get = function() {
  return (this.currentThisScope().flags & SCOPE_DIRECT_SUPER) > 0;
};
prototypeAccessors.treatFunctionsAsVar.get = function() {
  return this.treatFunctionsAsVarInScope(this.currentScope());
};
prototypeAccessors.allowNewDotTarget.get = function() {
  for (var i2 = this.scopeStack.length - 1; i2 >= 0; i2--) {
    var ref2 = this.scopeStack[i2];
    var flags = ref2.flags;
    if (flags & (SCOPE_CLASS_STATIC_BLOCK | SCOPE_CLASS_FIELD_INIT) || flags & SCOPE_FUNCTION && !(flags & SCOPE_ARROW)) {
      return true;
    }
  }
  return false;
};
prototypeAccessors.inClassStaticBlock.get = function() {
  return (this.currentVarScope().flags & SCOPE_CLASS_STATIC_BLOCK) > 0;
};
Parser.extend = function extend() {
  var plugins = [], len = arguments.length;
  while (len--) plugins[len] = arguments[len];
  var cls = this;
  for (var i2 = 0; i2 < plugins.length; i2++) {
    cls = plugins[i2](cls);
  }
  return cls;
};
Parser.parse = function parse2(input, options3) {
  return new this(options3, input).parse();
};
Parser.parseExpressionAt = function parseExpressionAt(input, pos, options3) {
  var parser = new this(options3, input, pos);
  parser.nextToken();
  return parser.parseExpression();
};
Parser.tokenizer = function tokenizer(input, options3) {
  return new this(options3, input);
};
Object.defineProperties(Parser.prototype, prototypeAccessors);
var pp$9 = Parser.prototype;
var literal = /^(?:'((?:\\[^]|[^'\\])*?)'|"((?:\\[^]|[^"\\])*?)")/;
pp$9.strictDirective = function(start) {
  if (this.options.ecmaVersion < 5) {
    return false;
  }
  for (; ; ) {
    skipWhiteSpace.lastIndex = start;
    start += skipWhiteSpace.exec(this.input)[0].length;
    var match = literal.exec(this.input.slice(start));
    if (!match) {
      return false;
    }
    if ((match[1] || match[2]) === "use strict") {
      skipWhiteSpace.lastIndex = start + match[0].length;
      var spaceAfter = skipWhiteSpace.exec(this.input), end = spaceAfter.index + spaceAfter[0].length;
      var next = this.input.charAt(end);
      return next === ";" || next === "}" || lineBreak.test(spaceAfter[0]) && !(/[(`.[+\-/*%<>=,?^&]/.test(next) || next === "!" && this.input.charAt(end + 1) === "=");
    }
    start += match[0].length;
    skipWhiteSpace.lastIndex = start;
    start += skipWhiteSpace.exec(this.input)[0].length;
    if (this.input[start] === ";") {
      start++;
    }
  }
};
pp$9.eat = function(type) {
  if (this.type === type) {
    this.next();
    return true;
  } else {
    return false;
  }
};
pp$9.isContextual = function(name) {
  return this.type === types$1.name && this.value === name && !this.containsEsc;
};
pp$9.eatContextual = function(name) {
  if (!this.isContextual(name)) {
    return false;
  }
  this.next();
  return true;
};
pp$9.expectContextual = function(name) {
  if (!this.eatContextual(name)) {
    this.unexpected();
  }
};
pp$9.canInsertSemicolon = function() {
  return this.type === types$1.eof || this.type === types$1.braceR || lineBreak.test(this.input.slice(this.lastTokEnd, this.start));
};
pp$9.insertSemicolon = function() {
  if (this.canInsertSemicolon()) {
    if (this.options.onInsertedSemicolon) {
      this.options.onInsertedSemicolon(this.lastTokEnd, this.lastTokEndLoc);
    }
    return true;
  }
};
pp$9.semicolon = function() {
  if (!this.eat(types$1.semi) && !this.insertSemicolon()) {
    this.unexpected();
  }
};
pp$9.afterTrailingComma = function(tokType, notNext) {
  if (this.type === tokType) {
    if (this.options.onTrailingComma) {
      this.options.onTrailingComma(this.lastTokStart, this.lastTokStartLoc);
    }
    if (!notNext) {
      this.next();
    }
    return true;
  }
};
pp$9.expect = function(type) {
  this.eat(type) || this.unexpected();
};
pp$9.unexpected = function(pos) {
  this.raise(pos != null ? pos : this.start, "Unexpected token");
};
var DestructuringErrors = function DestructuringErrors2() {
  this.shorthandAssign = this.trailingComma = this.parenthesizedAssign = this.parenthesizedBind = this.doubleProto = -1;
};
pp$9.checkPatternErrors = function(refDestructuringErrors, isAssign) {
  if (!refDestructuringErrors) {
    return;
  }
  if (refDestructuringErrors.trailingComma > -1) {
    this.raiseRecoverable(refDestructuringErrors.trailingComma, "Comma is not permitted after the rest element");
  }
  var parens = isAssign ? refDestructuringErrors.parenthesizedAssign : refDestructuringErrors.parenthesizedBind;
  if (parens > -1) {
    this.raiseRecoverable(parens, isAssign ? "Assigning to rvalue" : "Parenthesized pattern");
  }
};
pp$9.checkExpressionErrors = function(refDestructuringErrors, andThrow) {
  if (!refDestructuringErrors) {
    return false;
  }
  var shorthandAssign = refDestructuringErrors.shorthandAssign;
  var doubleProto = refDestructuringErrors.doubleProto;
  if (!andThrow) {
    return shorthandAssign >= 0 || doubleProto >= 0;
  }
  if (shorthandAssign >= 0) {
    this.raise(shorthandAssign, "Shorthand property assignments are valid only in destructuring patterns");
  }
  if (doubleProto >= 0) {
    this.raiseRecoverable(doubleProto, "Redefinition of __proto__ property");
  }
};
pp$9.checkYieldAwaitInDefaultParams = function() {
  if (this.yieldPos && (!this.awaitPos || this.yieldPos < this.awaitPos)) {
    this.raise(this.yieldPos, "Yield expression cannot be a default value");
  }
  if (this.awaitPos) {
    this.raise(this.awaitPos, "Await expression cannot be a default value");
  }
};
pp$9.isSimpleAssignTarget = function(expr) {
  if (expr.type === "ParenthesizedExpression") {
    return this.isSimpleAssignTarget(expr.expression);
  }
  return expr.type === "Identifier" || expr.type === "MemberExpression";
};
var pp$8 = Parser.prototype;
pp$8.parseTopLevel = function(node) {
  var exports2 = /* @__PURE__ */ Object.create(null);
  if (!node.body) {
    node.body = [];
  }
  while (this.type !== types$1.eof) {
    var stmt = this.parseStatement(null, true, exports2);
    node.body.push(stmt);
  }
  if (this.inModule) {
    for (var i2 = 0, list2 = Object.keys(this.undefinedExports); i2 < list2.length; i2 += 1) {
      var name = list2[i2];
      this.raiseRecoverable(this.undefinedExports[name].start, "Export '" + name + "' is not defined");
    }
  }
  this.adaptDirectivePrologue(node.body);
  this.next();
  node.sourceType = this.options.sourceType;
  return this.finishNode(node, "Program");
};
var loopLabel = { kind: "loop" };
var switchLabel = { kind: "switch" };
pp$8.isLet = function(context) {
  if (this.options.ecmaVersion < 6 || !this.isContextual("let")) {
    return false;
  }
  skipWhiteSpace.lastIndex = this.pos;
  var skip2 = skipWhiteSpace.exec(this.input);
  var next = this.pos + skip2[0].length, nextCh = this.input.charCodeAt(next);
  if (nextCh === 91 || nextCh === 92) {
    return true;
  }
  if (context) {
    return false;
  }
  if (nextCh === 123 || nextCh > 55295 && nextCh < 56320) {
    return true;
  }
  if (isIdentifierStart(nextCh, true)) {
    var pos = next + 1;
    while (isIdentifierChar(nextCh = this.input.charCodeAt(pos), true)) {
      ++pos;
    }
    if (nextCh === 92 || nextCh > 55295 && nextCh < 56320) {
      return true;
    }
    var ident = this.input.slice(next, pos);
    if (!keywordRelationalOperator.test(ident)) {
      return true;
    }
  }
  return false;
};
pp$8.isAsyncFunction = function() {
  if (this.options.ecmaVersion < 8 || !this.isContextual("async")) {
    return false;
  }
  skipWhiteSpace.lastIndex = this.pos;
  var skip2 = skipWhiteSpace.exec(this.input);
  var next = this.pos + skip2[0].length, after;
  return !lineBreak.test(this.input.slice(this.pos, next)) && this.input.slice(next, next + 8) === "function" && (next + 8 === this.input.length || !(isIdentifierChar(after = this.input.charCodeAt(next + 8)) || after > 55295 && after < 56320));
};
pp$8.isUsingKeyword = function(isAwaitUsing, isFor) {
  if (this.options.ecmaVersion < 17 || !this.isContextual(isAwaitUsing ? "await" : "using")) {
    return false;
  }
  skipWhiteSpace.lastIndex = this.pos;
  var skip2 = skipWhiteSpace.exec(this.input);
  var next = this.pos + skip2[0].length;
  if (lineBreak.test(this.input.slice(this.pos, next))) {
    return false;
  }
  if (isAwaitUsing) {
    var awaitEndPos = next + 5, after;
    if (this.input.slice(next, awaitEndPos) !== "using" || awaitEndPos === this.input.length || isIdentifierChar(after = this.input.charCodeAt(awaitEndPos)) || after > 55295 && after < 56320) {
      return false;
    }
    skipWhiteSpace.lastIndex = awaitEndPos;
    var skipAfterUsing = skipWhiteSpace.exec(this.input);
    if (skipAfterUsing && lineBreak.test(this.input.slice(awaitEndPos, awaitEndPos + skipAfterUsing[0].length))) {
      return false;
    }
  }
  if (isFor) {
    var ofEndPos = next + 2, after$1;
    if (this.input.slice(next, ofEndPos) === "of") {
      if (ofEndPos === this.input.length || !isIdentifierChar(after$1 = this.input.charCodeAt(ofEndPos)) && !(after$1 > 55295 && after$1 < 56320)) {
        return false;
      }
    }
  }
  var ch = this.input.charCodeAt(next);
  return isIdentifierStart(ch, true) || ch === 92;
};
pp$8.isAwaitUsing = function(isFor) {
  return this.isUsingKeyword(true, isFor);
};
pp$8.isUsing = function(isFor) {
  return this.isUsingKeyword(false, isFor);
};
pp$8.parseStatement = function(context, topLevel, exports2) {
  var starttype = this.type, node = this.startNode(), kind3;
  if (this.isLet(context)) {
    starttype = types$1._var;
    kind3 = "let";
  }
  switch (starttype) {
    case types$1._break:
    case types$1._continue:
      return this.parseBreakContinueStatement(node, starttype.keyword);
    case types$1._debugger:
      return this.parseDebuggerStatement(node);
    case types$1._do:
      return this.parseDoStatement(node);
    case types$1._for:
      return this.parseForStatement(node);
    case types$1._function:
      if (context && (this.strict || context !== "if" && context !== "label") && this.options.ecmaVersion >= 6) {
        this.unexpected();
      }
      return this.parseFunctionStatement(node, false, !context);
    case types$1._class:
      if (context) {
        this.unexpected();
      }
      return this.parseClass(node, true);
    case types$1._if:
      return this.parseIfStatement(node);
    case types$1._return:
      return this.parseReturnStatement(node);
    case types$1._switch:
      return this.parseSwitchStatement(node);
    case types$1._throw:
      return this.parseThrowStatement(node);
    case types$1._try:
      return this.parseTryStatement(node);
    case types$1._const:
    case types$1._var:
      kind3 = kind3 || this.value;
      if (context && kind3 !== "var") {
        this.unexpected();
      }
      return this.parseVarStatement(node, kind3);
    case types$1._while:
      return this.parseWhileStatement(node);
    case types$1._with:
      return this.parseWithStatement(node);
    case types$1.braceL:
      return this.parseBlock(true, node);
    case types$1.semi:
      return this.parseEmptyStatement(node);
    case types$1._export:
    case types$1._import:
      if (this.options.ecmaVersion > 10 && starttype === types$1._import) {
        skipWhiteSpace.lastIndex = this.pos;
        var skip2 = skipWhiteSpace.exec(this.input);
        var next = this.pos + skip2[0].length, nextCh = this.input.charCodeAt(next);
        if (nextCh === 40 || nextCh === 46) {
          return this.parseExpressionStatement(node, this.parseExpression());
        }
      }
      if (!this.options.allowImportExportEverywhere) {
        if (!topLevel) {
          this.raise(this.start, "'import' and 'export' may only appear at the top level");
        }
        if (!this.inModule) {
          this.raise(this.start, "'import' and 'export' may appear only with 'sourceType: module'");
        }
      }
      return starttype === types$1._import ? this.parseImport(node) : this.parseExport(node, exports2);
    // If the statement does not start with a statement keyword or a
    // brace, it's an ExpressionStatement or LabeledStatement. We
    // simply start parsing an expression, and afterwards, if the
    // next token is a colon and the expression was a simple
    // Identifier node, we switch to interpreting it as a label.
    default:
      if (this.isAsyncFunction()) {
        if (context) {
          this.unexpected();
        }
        this.next();
        return this.parseFunctionStatement(node, true, !context);
      }
      var usingKind = this.isAwaitUsing(false) ? "await using" : this.isUsing(false) ? "using" : null;
      if (usingKind) {
        if (topLevel && this.options.sourceType === "script") {
          this.raise(this.start, "Using declaration cannot appear in the top level when source type is `script`");
        }
        if (usingKind === "await using") {
          if (!this.canAwait) {
            this.raise(this.start, "Await using cannot appear outside of async function");
          }
          this.next();
        }
        this.next();
        this.parseVar(node, false, usingKind);
        this.semicolon();
        return this.finishNode(node, "VariableDeclaration");
      }
      var maybeName = this.value, expr = this.parseExpression();
      if (starttype === types$1.name && expr.type === "Identifier" && this.eat(types$1.colon)) {
        return this.parseLabeledStatement(node, maybeName, expr, context);
      } else {
        return this.parseExpressionStatement(node, expr);
      }
  }
};
pp$8.parseBreakContinueStatement = function(node, keyword) {
  var isBreak = keyword === "break";
  this.next();
  if (this.eat(types$1.semi) || this.insertSemicolon()) {
    node.label = null;
  } else if (this.type !== types$1.name) {
    this.unexpected();
  } else {
    node.label = this.parseIdent();
    this.semicolon();
  }
  var i2 = 0;
  for (; i2 < this.labels.length; ++i2) {
    var lab = this.labels[i2];
    if (node.label == null || lab.name === node.label.name) {
      if (lab.kind != null && (isBreak || lab.kind === "loop")) {
        break;
      }
      if (node.label && isBreak) {
        break;
      }
    }
  }
  if (i2 === this.labels.length) {
    this.raise(node.start, "Unsyntactic " + keyword);
  }
  return this.finishNode(node, isBreak ? "BreakStatement" : "ContinueStatement");
};
pp$8.parseDebuggerStatement = function(node) {
  this.next();
  this.semicolon();
  return this.finishNode(node, "DebuggerStatement");
};
pp$8.parseDoStatement = function(node) {
  this.next();
  this.labels.push(loopLabel);
  node.body = this.parseStatement("do");
  this.labels.pop();
  this.expect(types$1._while);
  node.test = this.parseParenExpression();
  if (this.options.ecmaVersion >= 6) {
    this.eat(types$1.semi);
  } else {
    this.semicolon();
  }
  return this.finishNode(node, "DoWhileStatement");
};
pp$8.parseForStatement = function(node) {
  this.next();
  var awaitAt = this.options.ecmaVersion >= 9 && this.canAwait && this.eatContextual("await") ? this.lastTokStart : -1;
  this.labels.push(loopLabel);
  this.enterScope(0);
  this.expect(types$1.parenL);
  if (this.type === types$1.semi) {
    if (awaitAt > -1) {
      this.unexpected(awaitAt);
    }
    return this.parseFor(node, null);
  }
  var isLet = this.isLet();
  if (this.type === types$1._var || this.type === types$1._const || isLet) {
    var init$1 = this.startNode(), kind3 = isLet ? "let" : this.value;
    this.next();
    this.parseVar(init$1, true, kind3);
    this.finishNode(init$1, "VariableDeclaration");
    return this.parseForAfterInit(node, init$1, awaitAt);
  }
  var startsWithLet = this.isContextual("let"), isForOf = false;
  var usingKind = this.isUsing(true) ? "using" : this.isAwaitUsing(true) ? "await using" : null;
  if (usingKind) {
    var init$2 = this.startNode();
    this.next();
    if (usingKind === "await using") {
      this.next();
    }
    this.parseVar(init$2, true, usingKind);
    this.finishNode(init$2, "VariableDeclaration");
    return this.parseForAfterInit(node, init$2, awaitAt);
  }
  var containsEsc = this.containsEsc;
  var refDestructuringErrors = new DestructuringErrors();
  var initPos = this.start;
  var init = awaitAt > -1 ? this.parseExprSubscripts(refDestructuringErrors, "await") : this.parseExpression(true, refDestructuringErrors);
  if (this.type === types$1._in || (isForOf = this.options.ecmaVersion >= 6 && this.isContextual("of"))) {
    if (awaitAt > -1) {
      if (this.type === types$1._in) {
        this.unexpected(awaitAt);
      }
      node.await = true;
    } else if (isForOf && this.options.ecmaVersion >= 8) {
      if (init.start === initPos && !containsEsc && init.type === "Identifier" && init.name === "async") {
        this.unexpected();
      } else if (this.options.ecmaVersion >= 9) {
        node.await = false;
      }
    }
    if (startsWithLet && isForOf) {
      this.raise(init.start, "The left-hand side of a for-of loop may not start with 'let'.");
    }
    this.toAssignable(init, false, refDestructuringErrors);
    this.checkLValPattern(init);
    return this.parseForIn(node, init);
  } else {
    this.checkExpressionErrors(refDestructuringErrors, true);
  }
  if (awaitAt > -1) {
    this.unexpected(awaitAt);
  }
  return this.parseFor(node, init);
};
pp$8.parseForAfterInit = function(node, init, awaitAt) {
  if ((this.type === types$1._in || this.options.ecmaVersion >= 6 && this.isContextual("of")) && init.declarations.length === 1) {
    if (this.options.ecmaVersion >= 9) {
      if (this.type === types$1._in) {
        if (awaitAt > -1) {
          this.unexpected(awaitAt);
        }
      } else {
        node.await = awaitAt > -1;
      }
    }
    return this.parseForIn(node, init);
  }
  if (awaitAt > -1) {
    this.unexpected(awaitAt);
  }
  return this.parseFor(node, init);
};
pp$8.parseFunctionStatement = function(node, isAsync, declarationPosition) {
  this.next();
  return this.parseFunction(node, FUNC_STATEMENT | (declarationPosition ? 0 : FUNC_HANGING_STATEMENT), false, isAsync);
};
pp$8.parseIfStatement = function(node) {
  this.next();
  node.test = this.parseParenExpression();
  node.consequent = this.parseStatement("if");
  node.alternate = this.eat(types$1._else) ? this.parseStatement("if") : null;
  return this.finishNode(node, "IfStatement");
};
pp$8.parseReturnStatement = function(node) {
  if (!this.inFunction && !this.options.allowReturnOutsideFunction) {
    this.raise(this.start, "'return' outside of function");
  }
  this.next();
  if (this.eat(types$1.semi) || this.insertSemicolon()) {
    node.argument = null;
  } else {
    node.argument = this.parseExpression();
    this.semicolon();
  }
  return this.finishNode(node, "ReturnStatement");
};
pp$8.parseSwitchStatement = function(node) {
  this.next();
  node.discriminant = this.parseParenExpression();
  node.cases = [];
  this.expect(types$1.braceL);
  this.labels.push(switchLabel);
  this.enterScope(0);
  var cur;
  for (var sawDefault = false; this.type !== types$1.braceR; ) {
    if (this.type === types$1._case || this.type === types$1._default) {
      var isCase = this.type === types$1._case;
      if (cur) {
        this.finishNode(cur, "SwitchCase");
      }
      node.cases.push(cur = this.startNode());
      cur.consequent = [];
      this.next();
      if (isCase) {
        cur.test = this.parseExpression();
      } else {
        if (sawDefault) {
          this.raiseRecoverable(this.lastTokStart, "Multiple default clauses");
        }
        sawDefault = true;
        cur.test = null;
      }
      this.expect(types$1.colon);
    } else {
      if (!cur) {
        this.unexpected();
      }
      cur.consequent.push(this.parseStatement(null));
    }
  }
  this.exitScope();
  if (cur) {
    this.finishNode(cur, "SwitchCase");
  }
  this.next();
  this.labels.pop();
  return this.finishNode(node, "SwitchStatement");
};
pp$8.parseThrowStatement = function(node) {
  this.next();
  if (lineBreak.test(this.input.slice(this.lastTokEnd, this.start))) {
    this.raise(this.lastTokEnd, "Illegal newline after throw");
  }
  node.argument = this.parseExpression();
  this.semicolon();
  return this.finishNode(node, "ThrowStatement");
};
var empty$1 = [];
pp$8.parseCatchClauseParam = function() {
  var param = this.parseBindingAtom();
  var simple = param.type === "Identifier";
  this.enterScope(simple ? SCOPE_SIMPLE_CATCH : 0);
  this.checkLValPattern(param, simple ? BIND_SIMPLE_CATCH : BIND_LEXICAL);
  this.expect(types$1.parenR);
  return param;
};
pp$8.parseTryStatement = function(node) {
  this.next();
  node.block = this.parseBlock();
  node.handler = null;
  if (this.type === types$1._catch) {
    var clause = this.startNode();
    this.next();
    if (this.eat(types$1.parenL)) {
      clause.param = this.parseCatchClauseParam();
    } else {
      if (this.options.ecmaVersion < 10) {
        this.unexpected();
      }
      clause.param = null;
      this.enterScope(0);
    }
    clause.body = this.parseBlock(false);
    this.exitScope();
    node.handler = this.finishNode(clause, "CatchClause");
  }
  node.finalizer = this.eat(types$1._finally) ? this.parseBlock() : null;
  if (!node.handler && !node.finalizer) {
    this.raise(node.start, "Missing catch or finally clause");
  }
  return this.finishNode(node, "TryStatement");
};
pp$8.parseVarStatement = function(node, kind3, allowMissingInitializer) {
  this.next();
  this.parseVar(node, false, kind3, allowMissingInitializer);
  this.semicolon();
  return this.finishNode(node, "VariableDeclaration");
};
pp$8.parseWhileStatement = function(node) {
  this.next();
  node.test = this.parseParenExpression();
  this.labels.push(loopLabel);
  node.body = this.parseStatement("while");
  this.labels.pop();
  return this.finishNode(node, "WhileStatement");
};
pp$8.parseWithStatement = function(node) {
  if (this.strict) {
    this.raise(this.start, "'with' in strict mode");
  }
  this.next();
  node.object = this.parseParenExpression();
  node.body = this.parseStatement("with");
  return this.finishNode(node, "WithStatement");
};
pp$8.parseEmptyStatement = function(node) {
  this.next();
  return this.finishNode(node, "EmptyStatement");
};
pp$8.parseLabeledStatement = function(node, maybeName, expr, context) {
  for (var i$1 = 0, list2 = this.labels; i$1 < list2.length; i$1 += 1) {
    var label = list2[i$1];
    if (label.name === maybeName) {
      this.raise(expr.start, "Label '" + maybeName + "' is already declared");
    }
  }
  var kind3 = this.type.isLoop ? "loop" : this.type === types$1._switch ? "switch" : null;
  for (var i2 = this.labels.length - 1; i2 >= 0; i2--) {
    var label$1 = this.labels[i2];
    if (label$1.statementStart === node.start) {
      label$1.statementStart = this.start;
      label$1.kind = kind3;
    } else {
      break;
    }
  }
  this.labels.push({ name: maybeName, kind: kind3, statementStart: this.start });
  node.body = this.parseStatement(context ? context.indexOf("label") === -1 ? context + "label" : context : "label");
  this.labels.pop();
  node.label = expr;
  return this.finishNode(node, "LabeledStatement");
};
pp$8.parseExpressionStatement = function(node, expr) {
  node.expression = expr;
  this.semicolon();
  return this.finishNode(node, "ExpressionStatement");
};
pp$8.parseBlock = function(createNewLexicalScope, node, exitStrict) {
  if (createNewLexicalScope === void 0) createNewLexicalScope = true;
  if (node === void 0) node = this.startNode();
  node.body = [];
  this.expect(types$1.braceL);
  if (createNewLexicalScope) {
    this.enterScope(0);
  }
  while (this.type !== types$1.braceR) {
    var stmt = this.parseStatement(null);
    node.body.push(stmt);
  }
  if (exitStrict) {
    this.strict = false;
  }
  this.next();
  if (createNewLexicalScope) {
    this.exitScope();
  }
  return this.finishNode(node, "BlockStatement");
};
pp$8.parseFor = function(node, init) {
  node.init = init;
  this.expect(types$1.semi);
  node.test = this.type === types$1.semi ? null : this.parseExpression();
  this.expect(types$1.semi);
  node.update = this.type === types$1.parenR ? null : this.parseExpression();
  this.expect(types$1.parenR);
  node.body = this.parseStatement("for");
  this.exitScope();
  this.labels.pop();
  return this.finishNode(node, "ForStatement");
};
pp$8.parseForIn = function(node, init) {
  var isForIn = this.type === types$1._in;
  this.next();
  if (init.type === "VariableDeclaration" && init.declarations[0].init != null && (!isForIn || this.options.ecmaVersion < 8 || this.strict || init.kind !== "var" || init.declarations[0].id.type !== "Identifier")) {
    this.raise(
      init.start,
      (isForIn ? "for-in" : "for-of") + " loop variable declaration may not have an initializer"
    );
  }
  node.left = init;
  node.right = isForIn ? this.parseExpression() : this.parseMaybeAssign();
  this.expect(types$1.parenR);
  node.body = this.parseStatement("for");
  this.exitScope();
  this.labels.pop();
  return this.finishNode(node, isForIn ? "ForInStatement" : "ForOfStatement");
};
pp$8.parseVar = function(node, isFor, kind3, allowMissingInitializer) {
  node.declarations = [];
  node.kind = kind3;
  for (; ; ) {
    var decl = this.startNode();
    this.parseVarId(decl, kind3);
    if (this.eat(types$1.eq)) {
      decl.init = this.parseMaybeAssign(isFor);
    } else if (!allowMissingInitializer && kind3 === "const" && !(this.type === types$1._in || this.options.ecmaVersion >= 6 && this.isContextual("of"))) {
      this.unexpected();
    } else if (!allowMissingInitializer && (kind3 === "using" || kind3 === "await using") && this.options.ecmaVersion >= 17 && this.type !== types$1._in && !this.isContextual("of")) {
      this.raise(this.lastTokEnd, "Missing initializer in " + kind3 + " declaration");
    } else if (!allowMissingInitializer && decl.id.type !== "Identifier" && !(isFor && (this.type === types$1._in || this.isContextual("of")))) {
      this.raise(this.lastTokEnd, "Complex binding patterns require an initialization value");
    } else {
      decl.init = null;
    }
    node.declarations.push(this.finishNode(decl, "VariableDeclarator"));
    if (!this.eat(types$1.comma)) {
      break;
    }
  }
  return node;
};
pp$8.parseVarId = function(decl, kind3) {
  decl.id = kind3 === "using" || kind3 === "await using" ? this.parseIdent() : this.parseBindingAtom();
  this.checkLValPattern(decl.id, kind3 === "var" ? BIND_VAR : BIND_LEXICAL, false);
};
var FUNC_STATEMENT = 1;
var FUNC_HANGING_STATEMENT = 2;
var FUNC_NULLABLE_ID = 4;
pp$8.parseFunction = function(node, statement, allowExpressionBody, isAsync, forInit) {
  this.initFunction(node);
  if (this.options.ecmaVersion >= 9 || this.options.ecmaVersion >= 6 && !isAsync) {
    if (this.type === types$1.star && statement & FUNC_HANGING_STATEMENT) {
      this.unexpected();
    }
    node.generator = this.eat(types$1.star);
  }
  if (this.options.ecmaVersion >= 8) {
    node.async = !!isAsync;
  }
  if (statement & FUNC_STATEMENT) {
    node.id = statement & FUNC_NULLABLE_ID && this.type !== types$1.name ? null : this.parseIdent();
    if (node.id && !(statement & FUNC_HANGING_STATEMENT)) {
      this.checkLValSimple(node.id, this.strict || node.generator || node.async ? this.treatFunctionsAsVar ? BIND_VAR : BIND_LEXICAL : BIND_FUNCTION);
    }
  }
  var oldYieldPos = this.yieldPos, oldAwaitPos = this.awaitPos, oldAwaitIdentPos = this.awaitIdentPos;
  this.yieldPos = 0;
  this.awaitPos = 0;
  this.awaitIdentPos = 0;
  this.enterScope(functionFlags(node.async, node.generator));
  if (!(statement & FUNC_STATEMENT)) {
    node.id = this.type === types$1.name ? this.parseIdent() : null;
  }
  this.parseFunctionParams(node);
  this.parseFunctionBody(node, allowExpressionBody, false, forInit);
  this.yieldPos = oldYieldPos;
  this.awaitPos = oldAwaitPos;
  this.awaitIdentPos = oldAwaitIdentPos;
  return this.finishNode(node, statement & FUNC_STATEMENT ? "FunctionDeclaration" : "FunctionExpression");
};
pp$8.parseFunctionParams = function(node) {
  this.expect(types$1.parenL);
  node.params = this.parseBindingList(types$1.parenR, false, this.options.ecmaVersion >= 8);
  this.checkYieldAwaitInDefaultParams();
};
pp$8.parseClass = function(node, isStatement) {
  this.next();
  var oldStrict = this.strict;
  this.strict = true;
  this.parseClassId(node, isStatement);
  this.parseClassSuper(node);
  var privateNameMap = this.enterClassBody();
  var classBody = this.startNode();
  var hadConstructor = false;
  classBody.body = [];
  this.expect(types$1.braceL);
  while (this.type !== types$1.braceR) {
    var element = this.parseClassElement(node.superClass !== null);
    if (element) {
      classBody.body.push(element);
      if (element.type === "MethodDefinition" && element.kind === "constructor") {
        if (hadConstructor) {
          this.raiseRecoverable(element.start, "Duplicate constructor in the same class");
        }
        hadConstructor = true;
      } else if (element.key && element.key.type === "PrivateIdentifier" && isPrivateNameConflicted(privateNameMap, element)) {
        this.raiseRecoverable(element.key.start, "Identifier '#" + element.key.name + "' has already been declared");
      }
    }
  }
  this.strict = oldStrict;
  this.next();
  node.body = this.finishNode(classBody, "ClassBody");
  this.exitClassBody();
  return this.finishNode(node, isStatement ? "ClassDeclaration" : "ClassExpression");
};
pp$8.parseClassElement = function(constructorAllowsSuper) {
  if (this.eat(types$1.semi)) {
    return null;
  }
  var ecmaVersion2 = this.options.ecmaVersion;
  var node = this.startNode();
  var keyName = "";
  var isGenerator = false;
  var isAsync = false;
  var kind3 = "method";
  var isStatic = false;
  if (this.eatContextual("static")) {
    if (ecmaVersion2 >= 13 && this.eat(types$1.braceL)) {
      this.parseClassStaticBlock(node);
      return node;
    }
    if (this.isClassElementNameStart() || this.type === types$1.star) {
      isStatic = true;
    } else {
      keyName = "static";
    }
  }
  node.static = isStatic;
  if (!keyName && ecmaVersion2 >= 8 && this.eatContextual("async")) {
    if ((this.isClassElementNameStart() || this.type === types$1.star) && !this.canInsertSemicolon()) {
      isAsync = true;
    } else {
      keyName = "async";
    }
  }
  if (!keyName && (ecmaVersion2 >= 9 || !isAsync) && this.eat(types$1.star)) {
    isGenerator = true;
  }
  if (!keyName && !isAsync && !isGenerator) {
    var lastValue = this.value;
    if (this.eatContextual("get") || this.eatContextual("set")) {
      if (this.isClassElementNameStart()) {
        kind3 = lastValue;
      } else {
        keyName = lastValue;
      }
    }
  }
  if (keyName) {
    node.computed = false;
    node.key = this.startNodeAt(this.lastTokStart, this.lastTokStartLoc);
    node.key.name = keyName;
    this.finishNode(node.key, "Identifier");
  } else {
    this.parseClassElementName(node);
  }
  if (ecmaVersion2 < 13 || this.type === types$1.parenL || kind3 !== "method" || isGenerator || isAsync) {
    var isConstructor = !node.static && checkKeyName(node, "constructor");
    var allowsDirectSuper = isConstructor && constructorAllowsSuper;
    if (isConstructor && kind3 !== "method") {
      this.raise(node.key.start, "Constructor can't have get/set modifier");
    }
    node.kind = isConstructor ? "constructor" : kind3;
    this.parseClassMethod(node, isGenerator, isAsync, allowsDirectSuper);
  } else {
    this.parseClassField(node);
  }
  return node;
};
pp$8.isClassElementNameStart = function() {
  return this.type === types$1.name || this.type === types$1.privateId || this.type === types$1.num || this.type === types$1.string || this.type === types$1.bracketL || this.type.keyword;
};
pp$8.parseClassElementName = function(element) {
  if (this.type === types$1.privateId) {
    if (this.value === "constructor") {
      this.raise(this.start, "Classes can't have an element named '#constructor'");
    }
    element.computed = false;
    element.key = this.parsePrivateIdent();
  } else {
    this.parsePropertyName(element);
  }
};
pp$8.parseClassMethod = function(method, isGenerator, isAsync, allowsDirectSuper) {
  var key4 = method.key;
  if (method.kind === "constructor") {
    if (isGenerator) {
      this.raise(key4.start, "Constructor can't be a generator");
    }
    if (isAsync) {
      this.raise(key4.start, "Constructor can't be an async method");
    }
  } else if (method.static && checkKeyName(method, "prototype")) {
    this.raise(key4.start, "Classes may not have a static property named prototype");
  }
  var value = method.value = this.parseMethod(isGenerator, isAsync, allowsDirectSuper);
  if (method.kind === "get" && value.params.length !== 0) {
    this.raiseRecoverable(value.start, "getter should have no params");
  }
  if (method.kind === "set" && value.params.length !== 1) {
    this.raiseRecoverable(value.start, "setter should have exactly one param");
  }
  if (method.kind === "set" && value.params[0].type === "RestElement") {
    this.raiseRecoverable(value.params[0].start, "Setter cannot use rest params");
  }
  return this.finishNode(method, "MethodDefinition");
};
pp$8.parseClassField = function(field) {
  if (checkKeyName(field, "constructor")) {
    this.raise(field.key.start, "Classes can't have a field named 'constructor'");
  } else if (field.static && checkKeyName(field, "prototype")) {
    this.raise(field.key.start, "Classes can't have a static field named 'prototype'");
  }
  if (this.eat(types$1.eq)) {
    this.enterScope(SCOPE_CLASS_FIELD_INIT | SCOPE_SUPER);
    field.value = this.parseMaybeAssign();
    this.exitScope();
  } else {
    field.value = null;
  }
  this.semicolon();
  return this.finishNode(field, "PropertyDefinition");
};
pp$8.parseClassStaticBlock = function(node) {
  node.body = [];
  var oldLabels = this.labels;
  this.labels = [];
  this.enterScope(SCOPE_CLASS_STATIC_BLOCK | SCOPE_SUPER);
  while (this.type !== types$1.braceR) {
    var stmt = this.parseStatement(null);
    node.body.push(stmt);
  }
  this.next();
  this.exitScope();
  this.labels = oldLabels;
  return this.finishNode(node, "StaticBlock");
};
pp$8.parseClassId = function(node, isStatement) {
  if (this.type === types$1.name) {
    node.id = this.parseIdent();
    if (isStatement) {
      this.checkLValSimple(node.id, BIND_LEXICAL, false);
    }
  } else {
    if (isStatement === true) {
      this.unexpected();
    }
    node.id = null;
  }
};
pp$8.parseClassSuper = function(node) {
  node.superClass = this.eat(types$1._extends) ? this.parseExprSubscripts(null, false) : null;
};
pp$8.enterClassBody = function() {
  var element = { declared: /* @__PURE__ */ Object.create(null), used: [] };
  this.privateNameStack.push(element);
  return element.declared;
};
pp$8.exitClassBody = function() {
  var ref2 = this.privateNameStack.pop();
  var declared = ref2.declared;
  var used = ref2.used;
  if (!this.options.checkPrivateFields) {
    return;
  }
  var len = this.privateNameStack.length;
  var parent = len === 0 ? null : this.privateNameStack[len - 1];
  for (var i2 = 0; i2 < used.length; ++i2) {
    var id = used[i2];
    if (!hasOwn(declared, id.name)) {
      if (parent) {
        parent.used.push(id);
      } else {
        this.raiseRecoverable(id.start, "Private field '#" + id.name + "' must be declared in an enclosing class");
      }
    }
  }
};
function isPrivateNameConflicted(privateNameMap, element) {
  var name = element.key.name;
  var curr = privateNameMap[name];
  var next = "true";
  if (element.type === "MethodDefinition" && (element.kind === "get" || element.kind === "set")) {
    next = (element.static ? "s" : "i") + element.kind;
  }
  if (curr === "iget" && next === "iset" || curr === "iset" && next === "iget" || curr === "sget" && next === "sset" || curr === "sset" && next === "sget") {
    privateNameMap[name] = "true";
    return false;
  } else if (!curr) {
    privateNameMap[name] = next;
    return false;
  } else {
    return true;
  }
}
function checkKeyName(node, name) {
  var computed = node.computed;
  var key4 = node.key;
  return !computed && (key4.type === "Identifier" && key4.name === name || key4.type === "Literal" && key4.value === name);
}
pp$8.parseExportAllDeclaration = function(node, exports2) {
  if (this.options.ecmaVersion >= 11) {
    if (this.eatContextual("as")) {
      node.exported = this.parseModuleExportName();
      this.checkExport(exports2, node.exported, this.lastTokStart);
    } else {
      node.exported = null;
    }
  }
  this.expectContextual("from");
  if (this.type !== types$1.string) {
    this.unexpected();
  }
  node.source = this.parseExprAtom();
  if (this.options.ecmaVersion >= 16) {
    node.attributes = this.parseWithClause();
  }
  this.semicolon();
  return this.finishNode(node, "ExportAllDeclaration");
};
pp$8.parseExport = function(node, exports2) {
  this.next();
  if (this.eat(types$1.star)) {
    return this.parseExportAllDeclaration(node, exports2);
  }
  if (this.eat(types$1._default)) {
    this.checkExport(exports2, "default", this.lastTokStart);
    node.declaration = this.parseExportDefaultDeclaration();
    return this.finishNode(node, "ExportDefaultDeclaration");
  }
  if (this.shouldParseExportStatement()) {
    node.declaration = this.parseExportDeclaration(node);
    if (node.declaration.type === "VariableDeclaration") {
      this.checkVariableExport(exports2, node.declaration.declarations);
    } else {
      this.checkExport(exports2, node.declaration.id, node.declaration.id.start);
    }
    node.specifiers = [];
    node.source = null;
    if (this.options.ecmaVersion >= 16) {
      node.attributes = [];
    }
  } else {
    node.declaration = null;
    node.specifiers = this.parseExportSpecifiers(exports2);
    if (this.eatContextual("from")) {
      if (this.type !== types$1.string) {
        this.unexpected();
      }
      node.source = this.parseExprAtom();
      if (this.options.ecmaVersion >= 16) {
        node.attributes = this.parseWithClause();
      }
    } else {
      for (var i2 = 0, list2 = node.specifiers; i2 < list2.length; i2 += 1) {
        var spec = list2[i2];
        this.checkUnreserved(spec.local);
        this.checkLocalExport(spec.local);
        if (spec.local.type === "Literal") {
          this.raise(spec.local.start, "A string literal cannot be used as an exported binding without `from`.");
        }
      }
      node.source = null;
      if (this.options.ecmaVersion >= 16) {
        node.attributes = [];
      }
    }
    this.semicolon();
  }
  return this.finishNode(node, "ExportNamedDeclaration");
};
pp$8.parseExportDeclaration = function(node) {
  return this.parseStatement(null);
};
pp$8.parseExportDefaultDeclaration = function() {
  var isAsync;
  if (this.type === types$1._function || (isAsync = this.isAsyncFunction())) {
    var fNode = this.startNode();
    this.next();
    if (isAsync) {
      this.next();
    }
    return this.parseFunction(fNode, FUNC_STATEMENT | FUNC_NULLABLE_ID, false, isAsync);
  } else if (this.type === types$1._class) {
    var cNode = this.startNode();
    return this.parseClass(cNode, "nullableID");
  } else {
    var declaration2 = this.parseMaybeAssign();
    this.semicolon();
    return declaration2;
  }
};
pp$8.checkExport = function(exports2, name, pos) {
  if (!exports2) {
    return;
  }
  if (typeof name !== "string") {
    name = name.type === "Identifier" ? name.name : name.value;
  }
  if (hasOwn(exports2, name)) {
    this.raiseRecoverable(pos, "Duplicate export '" + name + "'");
  }
  exports2[name] = true;
};
pp$8.checkPatternExport = function(exports2, pat) {
  var type = pat.type;
  if (type === "Identifier") {
    this.checkExport(exports2, pat, pat.start);
  } else if (type === "ObjectPattern") {
    for (var i2 = 0, list2 = pat.properties; i2 < list2.length; i2 += 1) {
      var prop = list2[i2];
      this.checkPatternExport(exports2, prop);
    }
  } else if (type === "ArrayPattern") {
    for (var i$1 = 0, list$1 = pat.elements; i$1 < list$1.length; i$1 += 1) {
      var elt = list$1[i$1];
      if (elt) {
        this.checkPatternExport(exports2, elt);
      }
    }
  } else if (type === "Property") {
    this.checkPatternExport(exports2, pat.value);
  } else if (type === "AssignmentPattern") {
    this.checkPatternExport(exports2, pat.left);
  } else if (type === "RestElement") {
    this.checkPatternExport(exports2, pat.argument);
  }
};
pp$8.checkVariableExport = function(exports2, decls) {
  if (!exports2) {
    return;
  }
  for (var i2 = 0, list2 = decls; i2 < list2.length; i2 += 1) {
    var decl = list2[i2];
    this.checkPatternExport(exports2, decl.id);
  }
};
pp$8.shouldParseExportStatement = function() {
  return this.type.keyword === "var" || this.type.keyword === "const" || this.type.keyword === "class" || this.type.keyword === "function" || this.isLet() || this.isAsyncFunction();
};
pp$8.parseExportSpecifier = function(exports2) {
  var node = this.startNode();
  node.local = this.parseModuleExportName();
  node.exported = this.eatContextual("as") ? this.parseModuleExportName() : node.local;
  this.checkExport(
    exports2,
    node.exported,
    node.exported.start
  );
  return this.finishNode(node, "ExportSpecifier");
};
pp$8.parseExportSpecifiers = function(exports2) {
  var nodes = [], first = true;
  this.expect(types$1.braceL);
  while (!this.eat(types$1.braceR)) {
    if (!first) {
      this.expect(types$1.comma);
      if (this.afterTrailingComma(types$1.braceR)) {
        break;
      }
    } else {
      first = false;
    }
    nodes.push(this.parseExportSpecifier(exports2));
  }
  return nodes;
};
pp$8.parseImport = function(node) {
  this.next();
  if (this.type === types$1.string) {
    node.specifiers = empty$1;
    node.source = this.parseExprAtom();
  } else {
    node.specifiers = this.parseImportSpecifiers();
    this.expectContextual("from");
    node.source = this.type === types$1.string ? this.parseExprAtom() : this.unexpected();
  }
  if (this.options.ecmaVersion >= 16) {
    node.attributes = this.parseWithClause();
  }
  this.semicolon();
  return this.finishNode(node, "ImportDeclaration");
};
pp$8.parseImportSpecifier = function() {
  var node = this.startNode();
  node.imported = this.parseModuleExportName();
  if (this.eatContextual("as")) {
    node.local = this.parseIdent();
  } else {
    this.checkUnreserved(node.imported);
    node.local = node.imported;
  }
  this.checkLValSimple(node.local, BIND_LEXICAL);
  return this.finishNode(node, "ImportSpecifier");
};
pp$8.parseImportDefaultSpecifier = function() {
  var node = this.startNode();
  node.local = this.parseIdent();
  this.checkLValSimple(node.local, BIND_LEXICAL);
  return this.finishNode(node, "ImportDefaultSpecifier");
};
pp$8.parseImportNamespaceSpecifier = function() {
  var node = this.startNode();
  this.next();
  this.expectContextual("as");
  node.local = this.parseIdent();
  this.checkLValSimple(node.local, BIND_LEXICAL);
  return this.finishNode(node, "ImportNamespaceSpecifier");
};
pp$8.parseImportSpecifiers = function() {
  var nodes = [], first = true;
  if (this.type === types$1.name) {
    nodes.push(this.parseImportDefaultSpecifier());
    if (!this.eat(types$1.comma)) {
      return nodes;
    }
  }
  if (this.type === types$1.star) {
    nodes.push(this.parseImportNamespaceSpecifier());
    return nodes;
  }
  this.expect(types$1.braceL);
  while (!this.eat(types$1.braceR)) {
    if (!first) {
      this.expect(types$1.comma);
      if (this.afterTrailingComma(types$1.braceR)) {
        break;
      }
    } else {
      first = false;
    }
    nodes.push(this.parseImportSpecifier());
  }
  return nodes;
};
pp$8.parseWithClause = function() {
  var nodes = [];
  if (!this.eat(types$1._with)) {
    return nodes;
  }
  this.expect(types$1.braceL);
  var attributeKeys = {};
  var first = true;
  while (!this.eat(types$1.braceR)) {
    if (!first) {
      this.expect(types$1.comma);
      if (this.afterTrailingComma(types$1.braceR)) {
        break;
      }
    } else {
      first = false;
    }
    var attr = this.parseImportAttribute();
    var keyName = attr.key.type === "Identifier" ? attr.key.name : attr.key.value;
    if (hasOwn(attributeKeys, keyName)) {
      this.raiseRecoverable(attr.key.start, "Duplicate attribute key '" + keyName + "'");
    }
    attributeKeys[keyName] = true;
    nodes.push(attr);
  }
  return nodes;
};
pp$8.parseImportAttribute = function() {
  var node = this.startNode();
  node.key = this.type === types$1.string ? this.parseExprAtom() : this.parseIdent(this.options.allowReserved !== "never");
  this.expect(types$1.colon);
  if (this.type !== types$1.string) {
    this.unexpected();
  }
  node.value = this.parseExprAtom();
  return this.finishNode(node, "ImportAttribute");
};
pp$8.parseModuleExportName = function() {
  if (this.options.ecmaVersion >= 13 && this.type === types$1.string) {
    var stringLiteral = this.parseLiteral(this.value);
    if (loneSurrogate.test(stringLiteral.value)) {
      this.raise(stringLiteral.start, "An export name cannot include a lone surrogate.");
    }
    return stringLiteral;
  }
  return this.parseIdent(true);
};
pp$8.adaptDirectivePrologue = function(statements) {
  for (var i2 = 0; i2 < statements.length && this.isDirectiveCandidate(statements[i2]); ++i2) {
    statements[i2].directive = statements[i2].expression.raw.slice(1, -1);
  }
};
pp$8.isDirectiveCandidate = function(statement) {
  return this.options.ecmaVersion >= 5 && statement.type === "ExpressionStatement" && statement.expression.type === "Literal" && typeof statement.expression.value === "string" && // Reject parenthesized strings.
  (this.input[statement.start] === '"' || this.input[statement.start] === "'");
};
var pp$7 = Parser.prototype;
pp$7.toAssignable = function(node, isBinding, refDestructuringErrors) {
  if (this.options.ecmaVersion >= 6 && node) {
    switch (node.type) {
      case "Identifier":
        if (this.inAsync && node.name === "await") {
          this.raise(node.start, "Cannot use 'await' as identifier inside an async function");
        }
        break;
      case "ObjectPattern":
      case "ArrayPattern":
      case "AssignmentPattern":
      case "RestElement":
        break;
      case "ObjectExpression":
        node.type = "ObjectPattern";
        if (refDestructuringErrors) {
          this.checkPatternErrors(refDestructuringErrors, true);
        }
        for (var i2 = 0, list2 = node.properties; i2 < list2.length; i2 += 1) {
          var prop = list2[i2];
          this.toAssignable(prop, isBinding);
          if (prop.type === "RestElement" && (prop.argument.type === "ArrayPattern" || prop.argument.type === "ObjectPattern")) {
            this.raise(prop.argument.start, "Unexpected token");
          }
        }
        break;
      case "Property":
        if (node.kind !== "init") {
          this.raise(node.key.start, "Object pattern can't contain getter or setter");
        }
        this.toAssignable(node.value, isBinding);
        break;
      case "ArrayExpression":
        node.type = "ArrayPattern";
        if (refDestructuringErrors) {
          this.checkPatternErrors(refDestructuringErrors, true);
        }
        this.toAssignableList(node.elements, isBinding);
        break;
      case "SpreadElement":
        node.type = "RestElement";
        this.toAssignable(node.argument, isBinding);
        if (node.argument.type === "AssignmentPattern") {
          this.raise(node.argument.start, "Rest elements cannot have a default value");
        }
        break;
      case "AssignmentExpression":
        if (node.operator !== "=") {
          this.raise(node.left.end, "Only '=' operator can be used for specifying default value.");
        }
        node.type = "AssignmentPattern";
        delete node.operator;
        this.toAssignable(node.left, isBinding);
        break;
      case "ParenthesizedExpression":
        this.toAssignable(node.expression, isBinding, refDestructuringErrors);
        break;
      case "ChainExpression":
        this.raiseRecoverable(node.start, "Optional chaining cannot appear in left-hand side");
        break;
      case "MemberExpression":
        if (!isBinding) {
          break;
        }
      default:
        this.raise(node.start, "Assigning to rvalue");
    }
  } else if (refDestructuringErrors) {
    this.checkPatternErrors(refDestructuringErrors, true);
  }
  return node;
};
pp$7.toAssignableList = function(exprList, isBinding) {
  var end = exprList.length;
  for (var i2 = 0; i2 < end; i2++) {
    var elt = exprList[i2];
    if (elt) {
      this.toAssignable(elt, isBinding);
    }
  }
  if (end) {
    var last = exprList[end - 1];
    if (this.options.ecmaVersion === 6 && isBinding && last && last.type === "RestElement" && last.argument.type !== "Identifier") {
      this.unexpected(last.argument.start);
    }
  }
  return exprList;
};
pp$7.parseSpread = function(refDestructuringErrors) {
  var node = this.startNode();
  this.next();
  node.argument = this.parseMaybeAssign(false, refDestructuringErrors);
  return this.finishNode(node, "SpreadElement");
};
pp$7.parseRestBinding = function() {
  var node = this.startNode();
  this.next();
  if (this.options.ecmaVersion === 6 && this.type !== types$1.name) {
    this.unexpected();
  }
  node.argument = this.parseBindingAtom();
  return this.finishNode(node, "RestElement");
};
pp$7.parseBindingAtom = function() {
  if (this.options.ecmaVersion >= 6) {
    switch (this.type) {
      case types$1.bracketL:
        var node = this.startNode();
        this.next();
        node.elements = this.parseBindingList(types$1.bracketR, true, true);
        return this.finishNode(node, "ArrayPattern");
      case types$1.braceL:
        return this.parseObj(true);
    }
  }
  return this.parseIdent();
};
pp$7.parseBindingList = function(close, allowEmpty, allowTrailingComma, allowModifiers) {
  var elts = [], first = true;
  while (!this.eat(close)) {
    if (first) {
      first = false;
    } else {
      this.expect(types$1.comma);
    }
    if (allowEmpty && this.type === types$1.comma) {
      elts.push(null);
    } else if (allowTrailingComma && this.afterTrailingComma(close)) {
      break;
    } else if (this.type === types$1.ellipsis) {
      var rest = this.parseRestBinding();
      this.parseBindingListItem(rest);
      elts.push(rest);
      if (this.type === types$1.comma) {
        this.raiseRecoverable(this.start, "Comma is not permitted after the rest element");
      }
      this.expect(close);
      break;
    } else {
      elts.push(this.parseAssignableListItem(allowModifiers));
    }
  }
  return elts;
};
pp$7.parseAssignableListItem = function(allowModifiers) {
  var elem = this.parseMaybeDefault(this.start, this.startLoc);
  this.parseBindingListItem(elem);
  return elem;
};
pp$7.parseBindingListItem = function(param) {
  return param;
};
pp$7.parseMaybeDefault = function(startPos, startLoc, left) {
  left = left || this.parseBindingAtom();
  if (this.options.ecmaVersion < 6 || !this.eat(types$1.eq)) {
    return left;
  }
  var node = this.startNodeAt(startPos, startLoc);
  node.left = left;
  node.right = this.parseMaybeAssign();
  return this.finishNode(node, "AssignmentPattern");
};
pp$7.checkLValSimple = function(expr, bindingType, checkClashes) {
  if (bindingType === void 0) bindingType = BIND_NONE;
  var isBind = bindingType !== BIND_NONE;
  switch (expr.type) {
    case "Identifier":
      if (this.strict && this.reservedWordsStrictBind.test(expr.name)) {
        this.raiseRecoverable(expr.start, (isBind ? "Binding " : "Assigning to ") + expr.name + " in strict mode");
      }
      if (isBind) {
        if (bindingType === BIND_LEXICAL && expr.name === "let") {
          this.raiseRecoverable(expr.start, "let is disallowed as a lexically bound name");
        }
        if (checkClashes) {
          if (hasOwn(checkClashes, expr.name)) {
            this.raiseRecoverable(expr.start, "Argument name clash");
          }
          checkClashes[expr.name] = true;
        }
        if (bindingType !== BIND_OUTSIDE) {
          this.declareName(expr.name, bindingType, expr.start);
        }
      }
      break;
    case "ChainExpression":
      this.raiseRecoverable(expr.start, "Optional chaining cannot appear in left-hand side");
      break;
    case "MemberExpression":
      if (isBind) {
        this.raiseRecoverable(expr.start, "Binding member expression");
      }
      break;
    case "ParenthesizedExpression":
      if (isBind) {
        this.raiseRecoverable(expr.start, "Binding parenthesized expression");
      }
      return this.checkLValSimple(expr.expression, bindingType, checkClashes);
    default:
      this.raise(expr.start, (isBind ? "Binding" : "Assigning to") + " rvalue");
  }
};
pp$7.checkLValPattern = function(expr, bindingType, checkClashes) {
  if (bindingType === void 0) bindingType = BIND_NONE;
  switch (expr.type) {
    case "ObjectPattern":
      for (var i2 = 0, list2 = expr.properties; i2 < list2.length; i2 += 1) {
        var prop = list2[i2];
        this.checkLValInnerPattern(prop, bindingType, checkClashes);
      }
      break;
    case "ArrayPattern":
      for (var i$1 = 0, list$1 = expr.elements; i$1 < list$1.length; i$1 += 1) {
        var elem = list$1[i$1];
        if (elem) {
          this.checkLValInnerPattern(elem, bindingType, checkClashes);
        }
      }
      break;
    default:
      this.checkLValSimple(expr, bindingType, checkClashes);
  }
};
pp$7.checkLValInnerPattern = function(expr, bindingType, checkClashes) {
  if (bindingType === void 0) bindingType = BIND_NONE;
  switch (expr.type) {
    case "Property":
      this.checkLValInnerPattern(expr.value, bindingType, checkClashes);
      break;
    case "AssignmentPattern":
      this.checkLValPattern(expr.left, bindingType, checkClashes);
      break;
    case "RestElement":
      this.checkLValPattern(expr.argument, bindingType, checkClashes);
      break;
    default:
      this.checkLValPattern(expr, bindingType, checkClashes);
  }
};
var TokContext = function TokContext2(token, isExpr, preserveSpace, override, generator) {
  this.token = token;
  this.isExpr = !!isExpr;
  this.preserveSpace = !!preserveSpace;
  this.override = override;
  this.generator = !!generator;
};
var types = {
  b_stat: new TokContext("{", false),
  b_expr: new TokContext("{", true),
  b_tmpl: new TokContext("${", false),
  p_stat: new TokContext("(", false),
  p_expr: new TokContext("(", true),
  q_tmpl: new TokContext("`", true, true, function(p2) {
    return p2.tryReadTemplateToken();
  }),
  f_stat: new TokContext("function", false),
  f_expr: new TokContext("function", true),
  f_expr_gen: new TokContext("function", true, false, null, true),
  f_gen: new TokContext("function", false, false, null, true)
};
var pp$6 = Parser.prototype;
pp$6.initialContext = function() {
  return [types.b_stat];
};
pp$6.curContext = function() {
  return this.context[this.context.length - 1];
};
pp$6.braceIsBlock = function(prevType) {
  var parent = this.curContext();
  if (parent === types.f_expr || parent === types.f_stat) {
    return true;
  }
  if (prevType === types$1.colon && (parent === types.b_stat || parent === types.b_expr)) {
    return !parent.isExpr;
  }
  if (prevType === types$1._return || prevType === types$1.name && this.exprAllowed) {
    return lineBreak.test(this.input.slice(this.lastTokEnd, this.start));
  }
  if (prevType === types$1._else || prevType === types$1.semi || prevType === types$1.eof || prevType === types$1.parenR || prevType === types$1.arrow) {
    return true;
  }
  if (prevType === types$1.braceL) {
    return parent === types.b_stat;
  }
  if (prevType === types$1._var || prevType === types$1._const || prevType === types$1.name) {
    return false;
  }
  return !this.exprAllowed;
};
pp$6.inGeneratorContext = function() {
  for (var i2 = this.context.length - 1; i2 >= 1; i2--) {
    var context = this.context[i2];
    if (context.token === "function") {
      return context.generator;
    }
  }
  return false;
};
pp$6.updateContext = function(prevType) {
  var update, type = this.type;
  if (type.keyword && prevType === types$1.dot) {
    this.exprAllowed = false;
  } else if (update = type.updateContext) {
    update.call(this, prevType);
  } else {
    this.exprAllowed = type.beforeExpr;
  }
};
pp$6.overrideContext = function(tokenCtx) {
  if (this.curContext() !== tokenCtx) {
    this.context[this.context.length - 1] = tokenCtx;
  }
};
types$1.parenR.updateContext = types$1.braceR.updateContext = function() {
  if (this.context.length === 1) {
    this.exprAllowed = true;
    return;
  }
  var out = this.context.pop();
  if (out === types.b_stat && this.curContext().token === "function") {
    out = this.context.pop();
  }
  this.exprAllowed = !out.isExpr;
};
types$1.braceL.updateContext = function(prevType) {
  this.context.push(this.braceIsBlock(prevType) ? types.b_stat : types.b_expr);
  this.exprAllowed = true;
};
types$1.dollarBraceL.updateContext = function() {
  this.context.push(types.b_tmpl);
  this.exprAllowed = true;
};
types$1.parenL.updateContext = function(prevType) {
  var statementParens = prevType === types$1._if || prevType === types$1._for || prevType === types$1._with || prevType === types$1._while;
  this.context.push(statementParens ? types.p_stat : types.p_expr);
  this.exprAllowed = true;
};
types$1.incDec.updateContext = function() {
};
types$1._function.updateContext = types$1._class.updateContext = function(prevType) {
  if (prevType.beforeExpr && prevType !== types$1._else && !(prevType === types$1.semi && this.curContext() !== types.p_stat) && !(prevType === types$1._return && lineBreak.test(this.input.slice(this.lastTokEnd, this.start))) && !((prevType === types$1.colon || prevType === types$1.braceL) && this.curContext() === types.b_stat)) {
    this.context.push(types.f_expr);
  } else {
    this.context.push(types.f_stat);
  }
  this.exprAllowed = false;
};
types$1.colon.updateContext = function() {
  if (this.curContext().token === "function") {
    this.context.pop();
  }
  this.exprAllowed = true;
};
types$1.backQuote.updateContext = function() {
  if (this.curContext() === types.q_tmpl) {
    this.context.pop();
  } else {
    this.context.push(types.q_tmpl);
  }
  this.exprAllowed = false;
};
types$1.star.updateContext = function(prevType) {
  if (prevType === types$1._function) {
    var index = this.context.length - 1;
    if (this.context[index] === types.f_expr) {
      this.context[index] = types.f_expr_gen;
    } else {
      this.context[index] = types.f_gen;
    }
  }
  this.exprAllowed = true;
};
types$1.name.updateContext = function(prevType) {
  var allowed = false;
  if (this.options.ecmaVersion >= 6 && prevType !== types$1.dot) {
    if (this.value === "of" && !this.exprAllowed || this.value === "yield" && this.inGeneratorContext()) {
      allowed = true;
    }
  }
  this.exprAllowed = allowed;
};
var pp$5 = Parser.prototype;
pp$5.checkPropClash = function(prop, propHash, refDestructuringErrors) {
  if (this.options.ecmaVersion >= 9 && prop.type === "SpreadElement") {
    return;
  }
  if (this.options.ecmaVersion >= 6 && (prop.computed || prop.method || prop.shorthand)) {
    return;
  }
  var key4 = prop.key;
  var name;
  switch (key4.type) {
    case "Identifier":
      name = key4.name;
      break;
    case "Literal":
      name = String(key4.value);
      break;
    default:
      return;
  }
  var kind3 = prop.kind;
  if (this.options.ecmaVersion >= 6) {
    if (name === "__proto__" && kind3 === "init") {
      if (propHash.proto) {
        if (refDestructuringErrors) {
          if (refDestructuringErrors.doubleProto < 0) {
            refDestructuringErrors.doubleProto = key4.start;
          }
        } else {
          this.raiseRecoverable(key4.start, "Redefinition of __proto__ property");
        }
      }
      propHash.proto = true;
    }
    return;
  }
  name = "$" + name;
  var other = propHash[name];
  if (other) {
    var redefinition;
    if (kind3 === "init") {
      redefinition = this.strict && other.init || other.get || other.set;
    } else {
      redefinition = other.init || other[kind3];
    }
    if (redefinition) {
      this.raiseRecoverable(key4.start, "Redefinition of property");
    }
  } else {
    other = propHash[name] = {
      init: false,
      get: false,
      set: false
    };
  }
  other[kind3] = true;
};
pp$5.parseExpression = function(forInit, refDestructuringErrors) {
  var startPos = this.start, startLoc = this.startLoc;
  var expr = this.parseMaybeAssign(forInit, refDestructuringErrors);
  if (this.type === types$1.comma) {
    var node = this.startNodeAt(startPos, startLoc);
    node.expressions = [expr];
    while (this.eat(types$1.comma)) {
      node.expressions.push(this.parseMaybeAssign(forInit, refDestructuringErrors));
    }
    return this.finishNode(node, "SequenceExpression");
  }
  return expr;
};
pp$5.parseMaybeAssign = function(forInit, refDestructuringErrors, afterLeftParse) {
  if (this.isContextual("yield")) {
    if (this.inGenerator) {
      return this.parseYield(forInit);
    } else {
      this.exprAllowed = false;
    }
  }
  var ownDestructuringErrors = false, oldParenAssign = -1, oldTrailingComma = -1, oldDoubleProto = -1;
  if (refDestructuringErrors) {
    oldParenAssign = refDestructuringErrors.parenthesizedAssign;
    oldTrailingComma = refDestructuringErrors.trailingComma;
    oldDoubleProto = refDestructuringErrors.doubleProto;
    refDestructuringErrors.parenthesizedAssign = refDestructuringErrors.trailingComma = -1;
  } else {
    refDestructuringErrors = new DestructuringErrors();
    ownDestructuringErrors = true;
  }
  var startPos = this.start, startLoc = this.startLoc;
  if (this.type === types$1.parenL || this.type === types$1.name) {
    this.potentialArrowAt = this.start;
    this.potentialArrowInForAwait = forInit === "await";
  }
  var left = this.parseMaybeConditional(forInit, refDestructuringErrors);
  if (afterLeftParse) {
    left = afterLeftParse.call(this, left, startPos, startLoc);
  }
  if (this.type.isAssign) {
    var node = this.startNodeAt(startPos, startLoc);
    node.operator = this.value;
    if (this.type === types$1.eq) {
      left = this.toAssignable(left, false, refDestructuringErrors);
    }
    if (!ownDestructuringErrors) {
      refDestructuringErrors.parenthesizedAssign = refDestructuringErrors.trailingComma = refDestructuringErrors.doubleProto = -1;
    }
    if (refDestructuringErrors.shorthandAssign >= left.start) {
      refDestructuringErrors.shorthandAssign = -1;
    }
    if (this.type === types$1.eq) {
      this.checkLValPattern(left);
    } else {
      this.checkLValSimple(left);
    }
    node.left = left;
    this.next();
    node.right = this.parseMaybeAssign(forInit);
    if (oldDoubleProto > -1) {
      refDestructuringErrors.doubleProto = oldDoubleProto;
    }
    return this.finishNode(node, "AssignmentExpression");
  } else {
    if (ownDestructuringErrors) {
      this.checkExpressionErrors(refDestructuringErrors, true);
    }
  }
  if (oldParenAssign > -1) {
    refDestructuringErrors.parenthesizedAssign = oldParenAssign;
  }
  if (oldTrailingComma > -1) {
    refDestructuringErrors.trailingComma = oldTrailingComma;
  }
  return left;
};
pp$5.parseMaybeConditional = function(forInit, refDestructuringErrors) {
  var startPos = this.start, startLoc = this.startLoc;
  var expr = this.parseExprOps(forInit, refDestructuringErrors);
  if (this.checkExpressionErrors(refDestructuringErrors)) {
    return expr;
  }
  if (this.eat(types$1.question)) {
    var node = this.startNodeAt(startPos, startLoc);
    node.test = expr;
    node.consequent = this.parseMaybeAssign();
    this.expect(types$1.colon);
    node.alternate = this.parseMaybeAssign(forInit);
    return this.finishNode(node, "ConditionalExpression");
  }
  return expr;
};
pp$5.parseExprOps = function(forInit, refDestructuringErrors) {
  var startPos = this.start, startLoc = this.startLoc;
  var expr = this.parseMaybeUnary(refDestructuringErrors, false, false, forInit);
  if (this.checkExpressionErrors(refDestructuringErrors)) {
    return expr;
  }
  return expr.start === startPos && expr.type === "ArrowFunctionExpression" ? expr : this.parseExprOp(expr, startPos, startLoc, -1, forInit);
};
pp$5.parseExprOp = function(left, leftStartPos, leftStartLoc, minPrec, forInit) {
  var prec = this.type.binop;
  if (prec != null && (!forInit || this.type !== types$1._in)) {
    if (prec > minPrec) {
      var logical = this.type === types$1.logicalOR || this.type === types$1.logicalAND;
      var coalesce = this.type === types$1.coalesce;
      if (coalesce) {
        prec = types$1.logicalAND.binop;
      }
      var op = this.value;
      this.next();
      var startPos = this.start, startLoc = this.startLoc;
      var right = this.parseExprOp(this.parseMaybeUnary(null, false, false, forInit), startPos, startLoc, prec, forInit);
      var node = this.buildBinary(leftStartPos, leftStartLoc, left, right, op, logical || coalesce);
      if (logical && this.type === types$1.coalesce || coalesce && (this.type === types$1.logicalOR || this.type === types$1.logicalAND)) {
        this.raiseRecoverable(this.start, "Logical expressions and coalesce expressions cannot be mixed. Wrap either by parentheses");
      }
      return this.parseExprOp(node, leftStartPos, leftStartLoc, minPrec, forInit);
    }
  }
  return left;
};
pp$5.buildBinary = function(startPos, startLoc, left, right, op, logical) {
  if (right.type === "PrivateIdentifier") {
    this.raise(right.start, "Private identifier can only be left side of binary expression");
  }
  var node = this.startNodeAt(startPos, startLoc);
  node.left = left;
  node.operator = op;
  node.right = right;
  return this.finishNode(node, logical ? "LogicalExpression" : "BinaryExpression");
};
pp$5.parseMaybeUnary = function(refDestructuringErrors, sawUnary, incDec, forInit) {
  var startPos = this.start, startLoc = this.startLoc, expr;
  if (this.isContextual("await") && this.canAwait) {
    expr = this.parseAwait(forInit);
    sawUnary = true;
  } else if (this.type.prefix) {
    var node = this.startNode(), update = this.type === types$1.incDec;
    node.operator = this.value;
    node.prefix = true;
    this.next();
    node.argument = this.parseMaybeUnary(null, true, update, forInit);
    this.checkExpressionErrors(refDestructuringErrors, true);
    if (update) {
      this.checkLValSimple(node.argument);
    } else if (this.strict && node.operator === "delete" && isLocalVariableAccess(node.argument)) {
      this.raiseRecoverable(node.start, "Deleting local variable in strict mode");
    } else if (node.operator === "delete" && isPrivateFieldAccess(node.argument)) {
      this.raiseRecoverable(node.start, "Private fields can not be deleted");
    } else {
      sawUnary = true;
    }
    expr = this.finishNode(node, update ? "UpdateExpression" : "UnaryExpression");
  } else if (!sawUnary && this.type === types$1.privateId) {
    if ((forInit || this.privateNameStack.length === 0) && this.options.checkPrivateFields) {
      this.unexpected();
    }
    expr = this.parsePrivateIdent();
    if (this.type !== types$1._in) {
      this.unexpected();
    }
  } else {
    expr = this.parseExprSubscripts(refDestructuringErrors, forInit);
    if (this.checkExpressionErrors(refDestructuringErrors)) {
      return expr;
    }
    while (this.type.postfix && !this.canInsertSemicolon()) {
      var node$1 = this.startNodeAt(startPos, startLoc);
      node$1.operator = this.value;
      node$1.prefix = false;
      node$1.argument = expr;
      this.checkLValSimple(expr);
      this.next();
      expr = this.finishNode(node$1, "UpdateExpression");
    }
  }
  if (!incDec && this.eat(types$1.starstar)) {
    if (sawUnary) {
      this.unexpected(this.lastTokStart);
    } else {
      return this.buildBinary(startPos, startLoc, expr, this.parseMaybeUnary(null, false, false, forInit), "**", false);
    }
  } else {
    return expr;
  }
};
function isLocalVariableAccess(node) {
  return node.type === "Identifier" || node.type === "ParenthesizedExpression" && isLocalVariableAccess(node.expression);
}
function isPrivateFieldAccess(node) {
  return node.type === "MemberExpression" && node.property.type === "PrivateIdentifier" || node.type === "ChainExpression" && isPrivateFieldAccess(node.expression) || node.type === "ParenthesizedExpression" && isPrivateFieldAccess(node.expression);
}
pp$5.parseExprSubscripts = function(refDestructuringErrors, forInit) {
  var startPos = this.start, startLoc = this.startLoc;
  var expr = this.parseExprAtom(refDestructuringErrors, forInit);
  if (expr.type === "ArrowFunctionExpression" && this.input.slice(this.lastTokStart, this.lastTokEnd) !== ")") {
    return expr;
  }
  var result = this.parseSubscripts(expr, startPos, startLoc, false, forInit);
  if (refDestructuringErrors && result.type === "MemberExpression") {
    if (refDestructuringErrors.parenthesizedAssign >= result.start) {
      refDestructuringErrors.parenthesizedAssign = -1;
    }
    if (refDestructuringErrors.parenthesizedBind >= result.start) {
      refDestructuringErrors.parenthesizedBind = -1;
    }
    if (refDestructuringErrors.trailingComma >= result.start) {
      refDestructuringErrors.trailingComma = -1;
    }
  }
  return result;
};
pp$5.parseSubscripts = function(base, startPos, startLoc, noCalls, forInit) {
  var maybeAsyncArrow = this.options.ecmaVersion >= 8 && base.type === "Identifier" && base.name === "async" && this.lastTokEnd === base.end && !this.canInsertSemicolon() && base.end - base.start === 5 && this.potentialArrowAt === base.start;
  var optionalChained = false;
  while (true) {
    var element = this.parseSubscript(base, startPos, startLoc, noCalls, maybeAsyncArrow, optionalChained, forInit);
    if (element.optional) {
      optionalChained = true;
    }
    if (element === base || element.type === "ArrowFunctionExpression") {
      if (optionalChained) {
        var chainNode = this.startNodeAt(startPos, startLoc);
        chainNode.expression = element;
        element = this.finishNode(chainNode, "ChainExpression");
      }
      return element;
    }
    base = element;
  }
};
pp$5.shouldParseAsyncArrow = function() {
  return !this.canInsertSemicolon() && this.eat(types$1.arrow);
};
pp$5.parseSubscriptAsyncArrow = function(startPos, startLoc, exprList, forInit) {
  return this.parseArrowExpression(this.startNodeAt(startPos, startLoc), exprList, true, forInit);
};
pp$5.parseSubscript = function(base, startPos, startLoc, noCalls, maybeAsyncArrow, optionalChained, forInit) {
  var optionalSupported = this.options.ecmaVersion >= 11;
  var optional = optionalSupported && this.eat(types$1.questionDot);
  if (noCalls && optional) {
    this.raise(this.lastTokStart, "Optional chaining cannot appear in the callee of new expressions");
  }
  var computed = this.eat(types$1.bracketL);
  if (computed || optional && this.type !== types$1.parenL && this.type !== types$1.backQuote || this.eat(types$1.dot)) {
    var node = this.startNodeAt(startPos, startLoc);
    node.object = base;
    if (computed) {
      node.property = this.parseExpression();
      this.expect(types$1.bracketR);
    } else if (this.type === types$1.privateId && base.type !== "Super") {
      node.property = this.parsePrivateIdent();
    } else {
      node.property = this.parseIdent(this.options.allowReserved !== "never");
    }
    node.computed = !!computed;
    if (optionalSupported) {
      node.optional = optional;
    }
    base = this.finishNode(node, "MemberExpression");
  } else if (!noCalls && this.eat(types$1.parenL)) {
    var refDestructuringErrors = new DestructuringErrors(), oldYieldPos = this.yieldPos, oldAwaitPos = this.awaitPos, oldAwaitIdentPos = this.awaitIdentPos;
    this.yieldPos = 0;
    this.awaitPos = 0;
    this.awaitIdentPos = 0;
    var exprList = this.parseExprList(types$1.parenR, this.options.ecmaVersion >= 8, false, refDestructuringErrors);
    if (maybeAsyncArrow && !optional && this.shouldParseAsyncArrow()) {
      this.checkPatternErrors(refDestructuringErrors, false);
      this.checkYieldAwaitInDefaultParams();
      if (this.awaitIdentPos > 0) {
        this.raise(this.awaitIdentPos, "Cannot use 'await' as identifier inside an async function");
      }
      this.yieldPos = oldYieldPos;
      this.awaitPos = oldAwaitPos;
      this.awaitIdentPos = oldAwaitIdentPos;
      return this.parseSubscriptAsyncArrow(startPos, startLoc, exprList, forInit);
    }
    this.checkExpressionErrors(refDestructuringErrors, true);
    this.yieldPos = oldYieldPos || this.yieldPos;
    this.awaitPos = oldAwaitPos || this.awaitPos;
    this.awaitIdentPos = oldAwaitIdentPos || this.awaitIdentPos;
    var node$1 = this.startNodeAt(startPos, startLoc);
    node$1.callee = base;
    node$1.arguments = exprList;
    if (optionalSupported) {
      node$1.optional = optional;
    }
    base = this.finishNode(node$1, "CallExpression");
  } else if (this.type === types$1.backQuote) {
    if (optional || optionalChained) {
      this.raise(this.start, "Optional chaining cannot appear in the tag of tagged template expressions");
    }
    var node$2 = this.startNodeAt(startPos, startLoc);
    node$2.tag = base;
    node$2.quasi = this.parseTemplate({ isTagged: true });
    base = this.finishNode(node$2, "TaggedTemplateExpression");
  }
  return base;
};
pp$5.parseExprAtom = function(refDestructuringErrors, forInit, forNew) {
  if (this.type === types$1.slash) {
    this.readRegexp();
  }
  var node, canBeArrow = this.potentialArrowAt === this.start;
  switch (this.type) {
    case types$1._super:
      if (!this.allowSuper) {
        this.raise(this.start, "'super' keyword outside a method");
      }
      node = this.startNode();
      this.next();
      if (this.type === types$1.parenL && !this.allowDirectSuper) {
        this.raise(node.start, "super() call outside constructor of a subclass");
      }
      if (this.type !== types$1.dot && this.type !== types$1.bracketL && this.type !== types$1.parenL) {
        this.unexpected();
      }
      return this.finishNode(node, "Super");
    case types$1._this:
      node = this.startNode();
      this.next();
      return this.finishNode(node, "ThisExpression");
    case types$1.name:
      var startPos = this.start, startLoc = this.startLoc, containsEsc = this.containsEsc;
      var id = this.parseIdent(false);
      if (this.options.ecmaVersion >= 8 && !containsEsc && id.name === "async" && !this.canInsertSemicolon() && this.eat(types$1._function)) {
        this.overrideContext(types.f_expr);
        return this.parseFunction(this.startNodeAt(startPos, startLoc), 0, false, true, forInit);
      }
      if (canBeArrow && !this.canInsertSemicolon()) {
        if (this.eat(types$1.arrow)) {
          return this.parseArrowExpression(this.startNodeAt(startPos, startLoc), [id], false, forInit);
        }
        if (this.options.ecmaVersion >= 8 && id.name === "async" && this.type === types$1.name && !containsEsc && (!this.potentialArrowInForAwait || this.value !== "of" || this.containsEsc)) {
          id = this.parseIdent(false);
          if (this.canInsertSemicolon() || !this.eat(types$1.arrow)) {
            this.unexpected();
          }
          return this.parseArrowExpression(this.startNodeAt(startPos, startLoc), [id], true, forInit);
        }
      }
      return id;
    case types$1.regexp:
      var value = this.value;
      node = this.parseLiteral(value.value);
      node.regex = { pattern: value.pattern, flags: value.flags };
      return node;
    case types$1.num:
    case types$1.string:
      return this.parseLiteral(this.value);
    case types$1._null:
    case types$1._true:
    case types$1._false:
      node = this.startNode();
      node.value = this.type === types$1._null ? null : this.type === types$1._true;
      node.raw = this.type.keyword;
      this.next();
      return this.finishNode(node, "Literal");
    case types$1.parenL:
      var start = this.start, expr = this.parseParenAndDistinguishExpression(canBeArrow, forInit);
      if (refDestructuringErrors) {
        if (refDestructuringErrors.parenthesizedAssign < 0 && !this.isSimpleAssignTarget(expr)) {
          refDestructuringErrors.parenthesizedAssign = start;
        }
        if (refDestructuringErrors.parenthesizedBind < 0) {
          refDestructuringErrors.parenthesizedBind = start;
        }
      }
      return expr;
    case types$1.bracketL:
      node = this.startNode();
      this.next();
      node.elements = this.parseExprList(types$1.bracketR, true, true, refDestructuringErrors);
      return this.finishNode(node, "ArrayExpression");
    case types$1.braceL:
      this.overrideContext(types.b_expr);
      return this.parseObj(false, refDestructuringErrors);
    case types$1._function:
      node = this.startNode();
      this.next();
      return this.parseFunction(node, 0);
    case types$1._class:
      return this.parseClass(this.startNode(), false);
    case types$1._new:
      return this.parseNew();
    case types$1.backQuote:
      return this.parseTemplate();
    case types$1._import:
      if (this.options.ecmaVersion >= 11) {
        return this.parseExprImport(forNew);
      } else {
        return this.unexpected();
      }
    default:
      return this.parseExprAtomDefault();
  }
};
pp$5.parseExprAtomDefault = function() {
  this.unexpected();
};
pp$5.parseExprImport = function(forNew) {
  var node = this.startNode();
  if (this.containsEsc) {
    this.raiseRecoverable(this.start, "Escape sequence in keyword import");
  }
  this.next();
  if (this.type === types$1.parenL && !forNew) {
    return this.parseDynamicImport(node);
  } else if (this.type === types$1.dot) {
    var meta = this.startNodeAt(node.start, node.loc && node.loc.start);
    meta.name = "import";
    node.meta = this.finishNode(meta, "Identifier");
    return this.parseImportMeta(node);
  } else {
    this.unexpected();
  }
};
pp$5.parseDynamicImport = function(node) {
  this.next();
  node.source = this.parseMaybeAssign();
  if (this.options.ecmaVersion >= 16) {
    if (!this.eat(types$1.parenR)) {
      this.expect(types$1.comma);
      if (!this.afterTrailingComma(types$1.parenR)) {
        node.options = this.parseMaybeAssign();
        if (!this.eat(types$1.parenR)) {
          this.expect(types$1.comma);
          if (!this.afterTrailingComma(types$1.parenR)) {
            this.unexpected();
          }
        }
      } else {
        node.options = null;
      }
    } else {
      node.options = null;
    }
  } else {
    if (!this.eat(types$1.parenR)) {
      var errorPos = this.start;
      if (this.eat(types$1.comma) && this.eat(types$1.parenR)) {
        this.raiseRecoverable(errorPos, "Trailing comma is not allowed in import()");
      } else {
        this.unexpected(errorPos);
      }
    }
  }
  return this.finishNode(node, "ImportExpression");
};
pp$5.parseImportMeta = function(node) {
  this.next();
  var containsEsc = this.containsEsc;
  node.property = this.parseIdent(true);
  if (node.property.name !== "meta") {
    this.raiseRecoverable(node.property.start, "The only valid meta property for import is 'import.meta'");
  }
  if (containsEsc) {
    this.raiseRecoverable(node.start, "'import.meta' must not contain escaped characters");
  }
  if (this.options.sourceType !== "module" && !this.options.allowImportExportEverywhere) {
    this.raiseRecoverable(node.start, "Cannot use 'import.meta' outside a module");
  }
  return this.finishNode(node, "MetaProperty");
};
pp$5.parseLiteral = function(value) {
  var node = this.startNode();
  node.value = value;
  node.raw = this.input.slice(this.start, this.end);
  if (node.raw.charCodeAt(node.raw.length - 1) === 110) {
    node.bigint = node.value != null ? node.value.toString() : node.raw.slice(0, -1).replace(/_/g, "");
  }
  this.next();
  return this.finishNode(node, "Literal");
};
pp$5.parseParenExpression = function() {
  this.expect(types$1.parenL);
  var val = this.parseExpression();
  this.expect(types$1.parenR);
  return val;
};
pp$5.shouldParseArrow = function(exprList) {
  return !this.canInsertSemicolon();
};
pp$5.parseParenAndDistinguishExpression = function(canBeArrow, forInit) {
  var startPos = this.start, startLoc = this.startLoc, val, allowTrailingComma = this.options.ecmaVersion >= 8;
  if (this.options.ecmaVersion >= 6) {
    this.next();
    var innerStartPos = this.start, innerStartLoc = this.startLoc;
    var exprList = [], first = true, lastIsComma = false;
    var refDestructuringErrors = new DestructuringErrors(), oldYieldPos = this.yieldPos, oldAwaitPos = this.awaitPos, spreadStart;
    this.yieldPos = 0;
    this.awaitPos = 0;
    while (this.type !== types$1.parenR) {
      first ? first = false : this.expect(types$1.comma);
      if (allowTrailingComma && this.afterTrailingComma(types$1.parenR, true)) {
        lastIsComma = true;
        break;
      } else if (this.type === types$1.ellipsis) {
        spreadStart = this.start;
        exprList.push(this.parseParenItem(this.parseRestBinding()));
        if (this.type === types$1.comma) {
          this.raiseRecoverable(
            this.start,
            "Comma is not permitted after the rest element"
          );
        }
        break;
      } else {
        exprList.push(this.parseMaybeAssign(false, refDestructuringErrors, this.parseParenItem));
      }
    }
    var innerEndPos = this.lastTokEnd, innerEndLoc = this.lastTokEndLoc;
    this.expect(types$1.parenR);
    if (canBeArrow && this.shouldParseArrow(exprList) && this.eat(types$1.arrow)) {
      this.checkPatternErrors(refDestructuringErrors, false);
      this.checkYieldAwaitInDefaultParams();
      this.yieldPos = oldYieldPos;
      this.awaitPos = oldAwaitPos;
      return this.parseParenArrowList(startPos, startLoc, exprList, forInit);
    }
    if (!exprList.length || lastIsComma) {
      this.unexpected(this.lastTokStart);
    }
    if (spreadStart) {
      this.unexpected(spreadStart);
    }
    this.checkExpressionErrors(refDestructuringErrors, true);
    this.yieldPos = oldYieldPos || this.yieldPos;
    this.awaitPos = oldAwaitPos || this.awaitPos;
    if (exprList.length > 1) {
      val = this.startNodeAt(innerStartPos, innerStartLoc);
      val.expressions = exprList;
      this.finishNodeAt(val, "SequenceExpression", innerEndPos, innerEndLoc);
    } else {
      val = exprList[0];
    }
  } else {
    val = this.parseParenExpression();
  }
  if (this.options.preserveParens) {
    var par = this.startNodeAt(startPos, startLoc);
    par.expression = val;
    return this.finishNode(par, "ParenthesizedExpression");
  } else {
    return val;
  }
};
pp$5.parseParenItem = function(item) {
  return item;
};
pp$5.parseParenArrowList = function(startPos, startLoc, exprList, forInit) {
  return this.parseArrowExpression(this.startNodeAt(startPos, startLoc), exprList, false, forInit);
};
var empty = [];
pp$5.parseNew = function() {
  if (this.containsEsc) {
    this.raiseRecoverable(this.start, "Escape sequence in keyword new");
  }
  var node = this.startNode();
  this.next();
  if (this.options.ecmaVersion >= 6 && this.type === types$1.dot) {
    var meta = this.startNodeAt(node.start, node.loc && node.loc.start);
    meta.name = "new";
    node.meta = this.finishNode(meta, "Identifier");
    this.next();
    var containsEsc = this.containsEsc;
    node.property = this.parseIdent(true);
    if (node.property.name !== "target") {
      this.raiseRecoverable(node.property.start, "The only valid meta property for new is 'new.target'");
    }
    if (containsEsc) {
      this.raiseRecoverable(node.start, "'new.target' must not contain escaped characters");
    }
    if (!this.allowNewDotTarget) {
      this.raiseRecoverable(node.start, "'new.target' can only be used in functions and class static block");
    }
    return this.finishNode(node, "MetaProperty");
  }
  var startPos = this.start, startLoc = this.startLoc;
  node.callee = this.parseSubscripts(this.parseExprAtom(null, false, true), startPos, startLoc, true, false);
  if (this.eat(types$1.parenL)) {
    node.arguments = this.parseExprList(types$1.parenR, this.options.ecmaVersion >= 8, false);
  } else {
    node.arguments = empty;
  }
  return this.finishNode(node, "NewExpression");
};
pp$5.parseTemplateElement = function(ref2) {
  var isTagged = ref2.isTagged;
  var elem = this.startNode();
  if (this.type === types$1.invalidTemplate) {
    if (!isTagged) {
      this.raiseRecoverable(this.start, "Bad escape sequence in untagged template literal");
    }
    elem.value = {
      raw: this.value.replace(/\r\n?/g, "\n"),
      cooked: null
    };
  } else {
    elem.value = {
      raw: this.input.slice(this.start, this.end).replace(/\r\n?/g, "\n"),
      cooked: this.value
    };
  }
  this.next();
  elem.tail = this.type === types$1.backQuote;
  return this.finishNode(elem, "TemplateElement");
};
pp$5.parseTemplate = function(ref2) {
  if (ref2 === void 0) ref2 = {};
  var isTagged = ref2.isTagged;
  if (isTagged === void 0) isTagged = false;
  var node = this.startNode();
  this.next();
  node.expressions = [];
  var curElt = this.parseTemplateElement({ isTagged });
  node.quasis = [curElt];
  while (!curElt.tail) {
    if (this.type === types$1.eof) {
      this.raise(this.pos, "Unterminated template literal");
    }
    this.expect(types$1.dollarBraceL);
    node.expressions.push(this.parseExpression());
    this.expect(types$1.braceR);
    node.quasis.push(curElt = this.parseTemplateElement({ isTagged }));
  }
  this.next();
  return this.finishNode(node, "TemplateLiteral");
};
pp$5.isAsyncProp = function(prop) {
  return !prop.computed && prop.key.type === "Identifier" && prop.key.name === "async" && (this.type === types$1.name || this.type === types$1.num || this.type === types$1.string || this.type === types$1.bracketL || this.type.keyword || this.options.ecmaVersion >= 9 && this.type === types$1.star) && !lineBreak.test(this.input.slice(this.lastTokEnd, this.start));
};
pp$5.parseObj = function(isPattern, refDestructuringErrors) {
  var node = this.startNode(), first = true, propHash = {};
  node.properties = [];
  this.next();
  while (!this.eat(types$1.braceR)) {
    if (!first) {
      this.expect(types$1.comma);
      if (this.options.ecmaVersion >= 5 && this.afterTrailingComma(types$1.braceR)) {
        break;
      }
    } else {
      first = false;
    }
    var prop = this.parseProperty(isPattern, refDestructuringErrors);
    if (!isPattern) {
      this.checkPropClash(prop, propHash, refDestructuringErrors);
    }
    node.properties.push(prop);
  }
  return this.finishNode(node, isPattern ? "ObjectPattern" : "ObjectExpression");
};
pp$5.parseProperty = function(isPattern, refDestructuringErrors) {
  var prop = this.startNode(), isGenerator, isAsync, startPos, startLoc;
  if (this.options.ecmaVersion >= 9 && this.eat(types$1.ellipsis)) {
    if (isPattern) {
      prop.argument = this.parseIdent(false);
      if (this.type === types$1.comma) {
        this.raiseRecoverable(this.start, "Comma is not permitted after the rest element");
      }
      return this.finishNode(prop, "RestElement");
    }
    prop.argument = this.parseMaybeAssign(false, refDestructuringErrors);
    if (this.type === types$1.comma && refDestructuringErrors && refDestructuringErrors.trailingComma < 0) {
      refDestructuringErrors.trailingComma = this.start;
    }
    return this.finishNode(prop, "SpreadElement");
  }
  if (this.options.ecmaVersion >= 6) {
    prop.method = false;
    prop.shorthand = false;
    if (isPattern || refDestructuringErrors) {
      startPos = this.start;
      startLoc = this.startLoc;
    }
    if (!isPattern) {
      isGenerator = this.eat(types$1.star);
    }
  }
  var containsEsc = this.containsEsc;
  this.parsePropertyName(prop);
  if (!isPattern && !containsEsc && this.options.ecmaVersion >= 8 && !isGenerator && this.isAsyncProp(prop)) {
    isAsync = true;
    isGenerator = this.options.ecmaVersion >= 9 && this.eat(types$1.star);
    this.parsePropertyName(prop);
  } else {
    isAsync = false;
  }
  this.parsePropertyValue(prop, isPattern, isGenerator, isAsync, startPos, startLoc, refDestructuringErrors, containsEsc);
  return this.finishNode(prop, "Property");
};
pp$5.parseGetterSetter = function(prop) {
  var kind3 = prop.key.name;
  this.parsePropertyName(prop);
  prop.value = this.parseMethod(false);
  prop.kind = kind3;
  var paramCount = prop.kind === "get" ? 0 : 1;
  if (prop.value.params.length !== paramCount) {
    var start = prop.value.start;
    if (prop.kind === "get") {
      this.raiseRecoverable(start, "getter should have no params");
    } else {
      this.raiseRecoverable(start, "setter should have exactly one param");
    }
  } else {
    if (prop.kind === "set" && prop.value.params[0].type === "RestElement") {
      this.raiseRecoverable(prop.value.params[0].start, "Setter cannot use rest params");
    }
  }
};
pp$5.parsePropertyValue = function(prop, isPattern, isGenerator, isAsync, startPos, startLoc, refDestructuringErrors, containsEsc) {
  if ((isGenerator || isAsync) && this.type === types$1.colon) {
    this.unexpected();
  }
  if (this.eat(types$1.colon)) {
    prop.value = isPattern ? this.parseMaybeDefault(this.start, this.startLoc) : this.parseMaybeAssign(false, refDestructuringErrors);
    prop.kind = "init";
  } else if (this.options.ecmaVersion >= 6 && this.type === types$1.parenL) {
    if (isPattern) {
      this.unexpected();
    }
    prop.method = true;
    prop.value = this.parseMethod(isGenerator, isAsync);
    prop.kind = "init";
  } else if (!isPattern && !containsEsc && this.options.ecmaVersion >= 5 && !prop.computed && prop.key.type === "Identifier" && (prop.key.name === "get" || prop.key.name === "set") && (this.type !== types$1.comma && this.type !== types$1.braceR && this.type !== types$1.eq)) {
    if (isGenerator || isAsync) {
      this.unexpected();
    }
    this.parseGetterSetter(prop);
  } else if (this.options.ecmaVersion >= 6 && !prop.computed && prop.key.type === "Identifier") {
    if (isGenerator || isAsync) {
      this.unexpected();
    }
    this.checkUnreserved(prop.key);
    if (prop.key.name === "await" && !this.awaitIdentPos) {
      this.awaitIdentPos = startPos;
    }
    if (isPattern) {
      prop.value = this.parseMaybeDefault(startPos, startLoc, this.copyNode(prop.key));
    } else if (this.type === types$1.eq && refDestructuringErrors) {
      if (refDestructuringErrors.shorthandAssign < 0) {
        refDestructuringErrors.shorthandAssign = this.start;
      }
      prop.value = this.parseMaybeDefault(startPos, startLoc, this.copyNode(prop.key));
    } else {
      prop.value = this.copyNode(prop.key);
    }
    prop.kind = "init";
    prop.shorthand = true;
  } else {
    this.unexpected();
  }
};
pp$5.parsePropertyName = function(prop) {
  if (this.options.ecmaVersion >= 6) {
    if (this.eat(types$1.bracketL)) {
      prop.computed = true;
      prop.key = this.parseMaybeAssign();
      this.expect(types$1.bracketR);
      return prop.key;
    } else {
      prop.computed = false;
    }
  }
  return prop.key = this.type === types$1.num || this.type === types$1.string ? this.parseExprAtom() : this.parseIdent(this.options.allowReserved !== "never");
};
pp$5.initFunction = function(node) {
  node.id = null;
  if (this.options.ecmaVersion >= 6) {
    node.generator = node.expression = false;
  }
  if (this.options.ecmaVersion >= 8) {
    node.async = false;
  }
};
pp$5.parseMethod = function(isGenerator, isAsync, allowDirectSuper) {
  var node = this.startNode(), oldYieldPos = this.yieldPos, oldAwaitPos = this.awaitPos, oldAwaitIdentPos = this.awaitIdentPos;
  this.initFunction(node);
  if (this.options.ecmaVersion >= 6) {
    node.generator = isGenerator;
  }
  if (this.options.ecmaVersion >= 8) {
    node.async = !!isAsync;
  }
  this.yieldPos = 0;
  this.awaitPos = 0;
  this.awaitIdentPos = 0;
  this.enterScope(functionFlags(isAsync, node.generator) | SCOPE_SUPER | (allowDirectSuper ? SCOPE_DIRECT_SUPER : 0));
  this.expect(types$1.parenL);
  node.params = this.parseBindingList(types$1.parenR, false, this.options.ecmaVersion >= 8);
  this.checkYieldAwaitInDefaultParams();
  this.parseFunctionBody(node, false, true, false);
  this.yieldPos = oldYieldPos;
  this.awaitPos = oldAwaitPos;
  this.awaitIdentPos = oldAwaitIdentPos;
  return this.finishNode(node, "FunctionExpression");
};
pp$5.parseArrowExpression = function(node, params, isAsync, forInit) {
  var oldYieldPos = this.yieldPos, oldAwaitPos = this.awaitPos, oldAwaitIdentPos = this.awaitIdentPos;
  this.enterScope(functionFlags(isAsync, false) | SCOPE_ARROW);
  this.initFunction(node);
  if (this.options.ecmaVersion >= 8) {
    node.async = !!isAsync;
  }
  this.yieldPos = 0;
  this.awaitPos = 0;
  this.awaitIdentPos = 0;
  node.params = this.toAssignableList(params, true);
  this.parseFunctionBody(node, true, false, forInit);
  this.yieldPos = oldYieldPos;
  this.awaitPos = oldAwaitPos;
  this.awaitIdentPos = oldAwaitIdentPos;
  return this.finishNode(node, "ArrowFunctionExpression");
};
pp$5.parseFunctionBody = function(node, isArrowFunction, isMethod, forInit) {
  var isExpression = isArrowFunction && this.type !== types$1.braceL;
  var oldStrict = this.strict, useStrict = false;
  if (isExpression) {
    node.body = this.parseMaybeAssign(forInit);
    node.expression = true;
    this.checkParams(node, false);
  } else {
    var nonSimple = this.options.ecmaVersion >= 7 && !this.isSimpleParamList(node.params);
    if (!oldStrict || nonSimple) {
      useStrict = this.strictDirective(this.end);
      if (useStrict && nonSimple) {
        this.raiseRecoverable(node.start, "Illegal 'use strict' directive in function with non-simple parameter list");
      }
    }
    var oldLabels = this.labels;
    this.labels = [];
    if (useStrict) {
      this.strict = true;
    }
    this.checkParams(node, !oldStrict && !useStrict && !isArrowFunction && !isMethod && this.isSimpleParamList(node.params));
    if (this.strict && node.id) {
      this.checkLValSimple(node.id, BIND_OUTSIDE);
    }
    node.body = this.parseBlock(false, void 0, useStrict && !oldStrict);
    node.expression = false;
    this.adaptDirectivePrologue(node.body.body);
    this.labels = oldLabels;
  }
  this.exitScope();
};
pp$5.isSimpleParamList = function(params) {
  for (var i2 = 0, list2 = params; i2 < list2.length; i2 += 1) {
    var param = list2[i2];
    if (param.type !== "Identifier") {
      return false;
    }
  }
  return true;
};
pp$5.checkParams = function(node, allowDuplicates) {
  var nameHash = /* @__PURE__ */ Object.create(null);
  for (var i2 = 0, list2 = node.params; i2 < list2.length; i2 += 1) {
    var param = list2[i2];
    this.checkLValInnerPattern(param, BIND_VAR, allowDuplicates ? null : nameHash);
  }
};
pp$5.parseExprList = function(close, allowTrailingComma, allowEmpty, refDestructuringErrors) {
  var elts = [], first = true;
  while (!this.eat(close)) {
    if (!first) {
      this.expect(types$1.comma);
      if (allowTrailingComma && this.afterTrailingComma(close)) {
        break;
      }
    } else {
      first = false;
    }
    var elt = void 0;
    if (allowEmpty && this.type === types$1.comma) {
      elt = null;
    } else if (this.type === types$1.ellipsis) {
      elt = this.parseSpread(refDestructuringErrors);
      if (refDestructuringErrors && this.type === types$1.comma && refDestructuringErrors.trailingComma < 0) {
        refDestructuringErrors.trailingComma = this.start;
      }
    } else {
      elt = this.parseMaybeAssign(false, refDestructuringErrors);
    }
    elts.push(elt);
  }
  return elts;
};
pp$5.checkUnreserved = function(ref2) {
  var start = ref2.start;
  var end = ref2.end;
  var name = ref2.name;
  if (this.inGenerator && name === "yield") {
    this.raiseRecoverable(start, "Cannot use 'yield' as identifier inside a generator");
  }
  if (this.inAsync && name === "await") {
    this.raiseRecoverable(start, "Cannot use 'await' as identifier inside an async function");
  }
  if (!(this.currentThisScope().flags & SCOPE_VAR) && name === "arguments") {
    this.raiseRecoverable(start, "Cannot use 'arguments' in class field initializer");
  }
  if (this.inClassStaticBlock && (name === "arguments" || name === "await")) {
    this.raise(start, "Cannot use " + name + " in class static initialization block");
  }
  if (this.keywords.test(name)) {
    this.raise(start, "Unexpected keyword '" + name + "'");
  }
  if (this.options.ecmaVersion < 6 && this.input.slice(start, end).indexOf("\\") !== -1) {
    return;
  }
  var re2 = this.strict ? this.reservedWordsStrict : this.reservedWords;
  if (re2.test(name)) {
    if (!this.inAsync && name === "await") {
      this.raiseRecoverable(start, "Cannot use keyword 'await' outside an async function");
    }
    this.raiseRecoverable(start, "The keyword '" + name + "' is reserved");
  }
};
pp$5.parseIdent = function(liberal) {
  var node = this.parseIdentNode();
  this.next(!!liberal);
  this.finishNode(node, "Identifier");
  if (!liberal) {
    this.checkUnreserved(node);
    if (node.name === "await" && !this.awaitIdentPos) {
      this.awaitIdentPos = node.start;
    }
  }
  return node;
};
pp$5.parseIdentNode = function() {
  var node = this.startNode();
  if (this.type === types$1.name) {
    node.name = this.value;
  } else if (this.type.keyword) {
    node.name = this.type.keyword;
    if ((node.name === "class" || node.name === "function") && (this.lastTokEnd !== this.lastTokStart + 1 || this.input.charCodeAt(this.lastTokStart) !== 46)) {
      this.context.pop();
    }
    this.type = types$1.name;
  } else {
    this.unexpected();
  }
  return node;
};
pp$5.parsePrivateIdent = function() {
  var node = this.startNode();
  if (this.type === types$1.privateId) {
    node.name = this.value;
  } else {
    this.unexpected();
  }
  this.next();
  this.finishNode(node, "PrivateIdentifier");
  if (this.options.checkPrivateFields) {
    if (this.privateNameStack.length === 0) {
      this.raise(node.start, "Private field '#" + node.name + "' must be declared in an enclosing class");
    } else {
      this.privateNameStack[this.privateNameStack.length - 1].used.push(node);
    }
  }
  return node;
};
pp$5.parseYield = function(forInit) {
  if (!this.yieldPos) {
    this.yieldPos = this.start;
  }
  var node = this.startNode();
  this.next();
  if (this.type === types$1.semi || this.canInsertSemicolon() || this.type !== types$1.star && !this.type.startsExpr) {
    node.delegate = false;
    node.argument = null;
  } else {
    node.delegate = this.eat(types$1.star);
    node.argument = this.parseMaybeAssign(forInit);
  }
  return this.finishNode(node, "YieldExpression");
};
pp$5.parseAwait = function(forInit) {
  if (!this.awaitPos) {
    this.awaitPos = this.start;
  }
  var node = this.startNode();
  this.next();
  node.argument = this.parseMaybeUnary(null, true, false, forInit);
  return this.finishNode(node, "AwaitExpression");
};
var pp$4 = Parser.prototype;
pp$4.raise = function(pos, message) {
  var loc = getLineInfo(this.input, pos);
  message += " (" + loc.line + ":" + loc.column + ")";
  if (this.sourceFile) {
    message += " in " + this.sourceFile;
  }
  var err = new SyntaxError(message);
  err.pos = pos;
  err.loc = loc;
  err.raisedAt = this.pos;
  throw err;
};
pp$4.raiseRecoverable = pp$4.raise;
pp$4.curPosition = function() {
  if (this.options.locations) {
    return new Position(this.curLine, this.pos - this.lineStart);
  }
};
var pp$3 = Parser.prototype;
var Scope = function Scope2(flags) {
  this.flags = flags;
  this.var = [];
  this.lexical = [];
  this.functions = [];
};
pp$3.enterScope = function(flags) {
  this.scopeStack.push(new Scope(flags));
};
pp$3.exitScope = function() {
  this.scopeStack.pop();
};
pp$3.treatFunctionsAsVarInScope = function(scope) {
  return scope.flags & SCOPE_FUNCTION || !this.inModule && scope.flags & SCOPE_TOP;
};
pp$3.declareName = function(name, bindingType, pos) {
  var redeclared = false;
  if (bindingType === BIND_LEXICAL) {
    var scope = this.currentScope();
    redeclared = scope.lexical.indexOf(name) > -1 || scope.functions.indexOf(name) > -1 || scope.var.indexOf(name) > -1;
    scope.lexical.push(name);
    if (this.inModule && scope.flags & SCOPE_TOP) {
      delete this.undefinedExports[name];
    }
  } else if (bindingType === BIND_SIMPLE_CATCH) {
    var scope$1 = this.currentScope();
    scope$1.lexical.push(name);
  } else if (bindingType === BIND_FUNCTION) {
    var scope$2 = this.currentScope();
    if (this.treatFunctionsAsVar) {
      redeclared = scope$2.lexical.indexOf(name) > -1;
    } else {
      redeclared = scope$2.lexical.indexOf(name) > -1 || scope$2.var.indexOf(name) > -1;
    }
    scope$2.functions.push(name);
  } else {
    for (var i2 = this.scopeStack.length - 1; i2 >= 0; --i2) {
      var scope$3 = this.scopeStack[i2];
      if (scope$3.lexical.indexOf(name) > -1 && !(scope$3.flags & SCOPE_SIMPLE_CATCH && scope$3.lexical[0] === name) || !this.treatFunctionsAsVarInScope(scope$3) && scope$3.functions.indexOf(name) > -1) {
        redeclared = true;
        break;
      }
      scope$3.var.push(name);
      if (this.inModule && scope$3.flags & SCOPE_TOP) {
        delete this.undefinedExports[name];
      }
      if (scope$3.flags & SCOPE_VAR) {
        break;
      }
    }
  }
  if (redeclared) {
    this.raiseRecoverable(pos, "Identifier '" + name + "' has already been declared");
  }
};
pp$3.checkLocalExport = function(id) {
  if (this.scopeStack[0].lexical.indexOf(id.name) === -1 && this.scopeStack[0].var.indexOf(id.name) === -1) {
    this.undefinedExports[id.name] = id;
  }
};
pp$3.currentScope = function() {
  return this.scopeStack[this.scopeStack.length - 1];
};
pp$3.currentVarScope = function() {
  for (var i2 = this.scopeStack.length - 1; ; i2--) {
    var scope = this.scopeStack[i2];
    if (scope.flags & (SCOPE_VAR | SCOPE_CLASS_FIELD_INIT | SCOPE_CLASS_STATIC_BLOCK)) {
      return scope;
    }
  }
};
pp$3.currentThisScope = function() {
  for (var i2 = this.scopeStack.length - 1; ; i2--) {
    var scope = this.scopeStack[i2];
    if (scope.flags & (SCOPE_VAR | SCOPE_CLASS_FIELD_INIT | SCOPE_CLASS_STATIC_BLOCK) && !(scope.flags & SCOPE_ARROW)) {
      return scope;
    }
  }
};
var Node = function Node2(parser, pos, loc) {
  this.type = "";
  this.start = pos;
  this.end = 0;
  if (parser.options.locations) {
    this.loc = new SourceLocation(parser, loc);
  }
  if (parser.options.directSourceFile) {
    this.sourceFile = parser.options.directSourceFile;
  }
  if (parser.options.ranges) {
    this.range = [pos, 0];
  }
};
var pp$2 = Parser.prototype;
pp$2.startNode = function() {
  return new Node(this, this.start, this.startLoc);
};
pp$2.startNodeAt = function(pos, loc) {
  return new Node(this, pos, loc);
};
function finishNodeAt(node, type, pos, loc) {
  node.type = type;
  node.end = pos;
  if (this.options.locations) {
    node.loc.end = loc;
  }
  if (this.options.ranges) {
    node.range[1] = pos;
  }
  return node;
}
pp$2.finishNode = function(node, type) {
  return finishNodeAt.call(this, node, type, this.lastTokEnd, this.lastTokEndLoc);
};
pp$2.finishNodeAt = function(node, type, pos, loc) {
  return finishNodeAt.call(this, node, type, pos, loc);
};
pp$2.copyNode = function(node) {
  var newNode = new Node(this, node.start, this.startLoc);
  for (var prop in node) {
    newNode[prop] = node[prop];
  }
  return newNode;
};
var scriptValuesAddedInUnicode = "Gara Garay Gukh Gurung_Khema Hrkt Katakana_Or_Hiragana Kawi Kirat_Rai Krai Nag_Mundari Nagm Ol_Onal Onao Sunu Sunuwar Todhri Todr Tulu_Tigalari Tutg Unknown Zzzz";
var ecma9BinaryProperties = "ASCII ASCII_Hex_Digit AHex Alphabetic Alpha Any Assigned Bidi_Control Bidi_C Bidi_Mirrored Bidi_M Case_Ignorable CI Cased Changes_When_Casefolded CWCF Changes_When_Casemapped CWCM Changes_When_Lowercased CWL Changes_When_NFKC_Casefolded CWKCF Changes_When_Titlecased CWT Changes_When_Uppercased CWU Dash Default_Ignorable_Code_Point DI Deprecated Dep Diacritic Dia Emoji Emoji_Component Emoji_Modifier Emoji_Modifier_Base Emoji_Presentation Extender Ext Grapheme_Base Gr_Base Grapheme_Extend Gr_Ext Hex_Digit Hex IDS_Binary_Operator IDSB IDS_Trinary_Operator IDST ID_Continue IDC ID_Start IDS Ideographic Ideo Join_Control Join_C Logical_Order_Exception LOE Lowercase Lower Math Noncharacter_Code_Point NChar Pattern_Syntax Pat_Syn Pattern_White_Space Pat_WS Quotation_Mark QMark Radical Regional_Indicator RI Sentence_Terminal STerm Soft_Dotted SD Terminal_Punctuation Term Unified_Ideograph UIdeo Uppercase Upper Variation_Selector VS White_Space space XID_Continue XIDC XID_Start XIDS";
var ecma10BinaryProperties = ecma9BinaryProperties + " Extended_Pictographic";
var ecma11BinaryProperties = ecma10BinaryProperties;
var ecma12BinaryProperties = ecma11BinaryProperties + " EBase EComp EMod EPres ExtPict";
var ecma13BinaryProperties = ecma12BinaryProperties;
var ecma14BinaryProperties = ecma13BinaryProperties;
var unicodeBinaryProperties = {
  9: ecma9BinaryProperties,
  10: ecma10BinaryProperties,
  11: ecma11BinaryProperties,
  12: ecma12BinaryProperties,
  13: ecma13BinaryProperties,
  14: ecma14BinaryProperties
};
var ecma14BinaryPropertiesOfStrings = "Basic_Emoji Emoji_Keycap_Sequence RGI_Emoji_Modifier_Sequence RGI_Emoji_Flag_Sequence RGI_Emoji_Tag_Sequence RGI_Emoji_ZWJ_Sequence RGI_Emoji";
var unicodeBinaryPropertiesOfStrings = {
  9: "",
  10: "",
  11: "",
  12: "",
  13: "",
  14: ecma14BinaryPropertiesOfStrings
};
var unicodeGeneralCategoryValues = "Cased_Letter LC Close_Punctuation Pe Connector_Punctuation Pc Control Cc cntrl Currency_Symbol Sc Dash_Punctuation Pd Decimal_Number Nd digit Enclosing_Mark Me Final_Punctuation Pf Format Cf Initial_Punctuation Pi Letter L Letter_Number Nl Line_Separator Zl Lowercase_Letter Ll Mark M Combining_Mark Math_Symbol Sm Modifier_Letter Lm Modifier_Symbol Sk Nonspacing_Mark Mn Number N Open_Punctuation Ps Other C Other_Letter Lo Other_Number No Other_Punctuation Po Other_Symbol So Paragraph_Separator Zp Private_Use Co Punctuation P punct Separator Z Space_Separator Zs Spacing_Mark Mc Surrogate Cs Symbol S Titlecase_Letter Lt Unassigned Cn Uppercase_Letter Lu";
var ecma9ScriptValues = "Adlam Adlm Ahom Anatolian_Hieroglyphs Hluw Arabic Arab Armenian Armn Avestan Avst Balinese Bali Bamum Bamu Bassa_Vah Bass Batak Batk Bengali Beng Bhaiksuki Bhks Bopomofo Bopo Brahmi Brah Braille Brai Buginese Bugi Buhid Buhd Canadian_Aboriginal Cans Carian Cari Caucasian_Albanian Aghb Chakma Cakm Cham Cham Cherokee Cher Common Zyyy Coptic Copt Qaac Cuneiform Xsux Cypriot Cprt Cyrillic Cyrl Deseret Dsrt Devanagari Deva Duployan Dupl Egyptian_Hieroglyphs Egyp Elbasan Elba Ethiopic Ethi Georgian Geor Glagolitic Glag Gothic Goth Grantha Gran Greek Grek Gujarati Gujr Gurmukhi Guru Han Hani Hangul Hang Hanunoo Hano Hatran Hatr Hebrew Hebr Hiragana Hira Imperial_Aramaic Armi Inherited Zinh Qaai Inscriptional_Pahlavi Phli Inscriptional_Parthian Prti Javanese Java Kaithi Kthi Kannada Knda Katakana Kana Kayah_Li Kali Kharoshthi Khar Khmer Khmr Khojki Khoj Khudawadi Sind Lao Laoo Latin Latn Lepcha Lepc Limbu Limb Linear_A Lina Linear_B Linb Lisu Lisu Lycian Lyci Lydian Lydi Mahajani Mahj Malayalam Mlym Mandaic Mand Manichaean Mani Marchen Marc Masaram_Gondi Gonm Meetei_Mayek Mtei Mende_Kikakui Mend Meroitic_Cursive Merc Meroitic_Hieroglyphs Mero Miao Plrd Modi Mongolian Mong Mro Mroo Multani Mult Myanmar Mymr Nabataean Nbat New_Tai_Lue Talu Newa Newa Nko Nkoo Nushu Nshu Ogham Ogam Ol_Chiki Olck Old_Hungarian Hung Old_Italic Ital Old_North_Arabian Narb Old_Permic Perm Old_Persian Xpeo Old_South_Arabian Sarb Old_Turkic Orkh Oriya Orya Osage Osge Osmanya Osma Pahawh_Hmong Hmng Palmyrene Palm Pau_Cin_Hau Pauc Phags_Pa Phag Phoenician Phnx Psalter_Pahlavi Phlp Rejang Rjng Runic Runr Samaritan Samr Saurashtra Saur Sharada Shrd Shavian Shaw Siddham Sidd SignWriting Sgnw Sinhala Sinh Sora_Sompeng Sora Soyombo Soyo Sundanese Sund Syloti_Nagri Sylo Syriac Syrc Tagalog Tglg Tagbanwa Tagb Tai_Le Tale Tai_Tham Lana Tai_Viet Tavt Takri Takr Tamil Taml Tangut Tang Telugu Telu Thaana Thaa Thai Thai Tibetan Tibt Tifinagh Tfng Tirhuta Tirh Ugaritic Ugar Vai Vaii Warang_Citi Wara Yi Yiii Zanabazar_Square Zanb";
var ecma10ScriptValues = ecma9ScriptValues + " Dogra Dogr Gunjala_Gondi Gong Hanifi_Rohingya Rohg Makasar Maka Medefaidrin Medf Old_Sogdian Sogo Sogdian Sogd";
var ecma11ScriptValues = ecma10ScriptValues + " Elymaic Elym Nandinagari Nand Nyiakeng_Puachue_Hmong Hmnp Wancho Wcho";
var ecma12ScriptValues = ecma11ScriptValues + " Chorasmian Chrs Diak Dives_Akuru Khitan_Small_Script Kits Yezi Yezidi";
var ecma13ScriptValues = ecma12ScriptValues + " Cypro_Minoan Cpmn Old_Uyghur Ougr Tangsa Tnsa Toto Vithkuqi Vith";
var ecma14ScriptValues = ecma13ScriptValues + " " + scriptValuesAddedInUnicode;
var unicodeScriptValues = {
  9: ecma9ScriptValues,
  10: ecma10ScriptValues,
  11: ecma11ScriptValues,
  12: ecma12ScriptValues,
  13: ecma13ScriptValues,
  14: ecma14ScriptValues
};
var data = {};
function buildUnicodeData(ecmaVersion2) {
  var d2 = data[ecmaVersion2] = {
    binary: wordsRegexp(unicodeBinaryProperties[ecmaVersion2] + " " + unicodeGeneralCategoryValues),
    binaryOfStrings: wordsRegexp(unicodeBinaryPropertiesOfStrings[ecmaVersion2]),
    nonBinary: {
      General_Category: wordsRegexp(unicodeGeneralCategoryValues),
      Script: wordsRegexp(unicodeScriptValues[ecmaVersion2])
    }
  };
  d2.nonBinary.Script_Extensions = d2.nonBinary.Script;
  d2.nonBinary.gc = d2.nonBinary.General_Category;
  d2.nonBinary.sc = d2.nonBinary.Script;
  d2.nonBinary.scx = d2.nonBinary.Script_Extensions;
}
for (i = 0, list = [9, 10, 11, 12, 13, 14]; i < list.length; i += 1) {
  ecmaVersion = list[i];
  buildUnicodeData(ecmaVersion);
}
var ecmaVersion;
var i;
var list;
var pp$1 = Parser.prototype;
var BranchID = function BranchID2(parent, base) {
  this.parent = parent;
  this.base = base || this;
};
BranchID.prototype.separatedFrom = function separatedFrom(alt) {
  for (var self = this; self; self = self.parent) {
    for (var other = alt; other; other = other.parent) {
      if (self.base === other.base && self !== other) {
        return true;
      }
    }
  }
  return false;
};
BranchID.prototype.sibling = function sibling() {
  return new BranchID(this.parent, this.base);
};
var RegExpValidationState = function RegExpValidationState2(parser) {
  this.parser = parser;
  this.validFlags = "gim" + (parser.options.ecmaVersion >= 6 ? "uy" : "") + (parser.options.ecmaVersion >= 9 ? "s" : "") + (parser.options.ecmaVersion >= 13 ? "d" : "") + (parser.options.ecmaVersion >= 15 ? "v" : "");
  this.unicodeProperties = data[parser.options.ecmaVersion >= 14 ? 14 : parser.options.ecmaVersion];
  this.source = "";
  this.flags = "";
  this.start = 0;
  this.switchU = false;
  this.switchV = false;
  this.switchN = false;
  this.pos = 0;
  this.lastIntValue = 0;
  this.lastStringValue = "";
  this.lastAssertionIsQuantifiable = false;
  this.numCapturingParens = 0;
  this.maxBackReference = 0;
  this.groupNames = /* @__PURE__ */ Object.create(null);
  this.backReferenceNames = [];
  this.branchID = null;
};
RegExpValidationState.prototype.reset = function reset(start, pattern, flags) {
  var unicodeSets = flags.indexOf("v") !== -1;
  var unicode = flags.indexOf("u") !== -1;
  this.start = start | 0;
  this.source = pattern + "";
  this.flags = flags;
  if (unicodeSets && this.parser.options.ecmaVersion >= 15) {
    this.switchU = true;
    this.switchV = true;
    this.switchN = true;
  } else {
    this.switchU = unicode && this.parser.options.ecmaVersion >= 6;
    this.switchV = false;
    this.switchN = unicode && this.parser.options.ecmaVersion >= 9;
  }
};
RegExpValidationState.prototype.raise = function raise(message) {
  this.parser.raiseRecoverable(this.start, "Invalid regular expression: /" + this.source + "/: " + message);
};
RegExpValidationState.prototype.at = function at2(i2, forceU) {
  if (forceU === void 0) forceU = false;
  var s2 = this.source;
  var l2 = s2.length;
  if (i2 >= l2) {
    return -1;
  }
  var c2 = s2.charCodeAt(i2);
  if (!(forceU || this.switchU) || c2 <= 55295 || c2 >= 57344 || i2 + 1 >= l2) {
    return c2;
  }
  var next = s2.charCodeAt(i2 + 1);
  return next >= 56320 && next <= 57343 ? (c2 << 10) + next - 56613888 : c2;
};
RegExpValidationState.prototype.nextIndex = function nextIndex(i2, forceU) {
  if (forceU === void 0) forceU = false;
  var s2 = this.source;
  var l2 = s2.length;
  if (i2 >= l2) {
    return l2;
  }
  var c2 = s2.charCodeAt(i2), next;
  if (!(forceU || this.switchU) || c2 <= 55295 || c2 >= 57344 || i2 + 1 >= l2 || (next = s2.charCodeAt(i2 + 1)) < 56320 || next > 57343) {
    return i2 + 1;
  }
  return i2 + 2;
};
RegExpValidationState.prototype.current = function current(forceU) {
  if (forceU === void 0) forceU = false;
  return this.at(this.pos, forceU);
};
RegExpValidationState.prototype.lookahead = function lookahead(forceU) {
  if (forceU === void 0) forceU = false;
  return this.at(this.nextIndex(this.pos, forceU), forceU);
};
RegExpValidationState.prototype.advance = function advance(forceU) {
  if (forceU === void 0) forceU = false;
  this.pos = this.nextIndex(this.pos, forceU);
};
RegExpValidationState.prototype.eat = function eat(ch, forceU) {
  if (forceU === void 0) forceU = false;
  if (this.current(forceU) === ch) {
    this.advance(forceU);
    return true;
  }
  return false;
};
RegExpValidationState.prototype.eatChars = function eatChars(chs, forceU) {
  if (forceU === void 0) forceU = false;
  var pos = this.pos;
  for (var i2 = 0, list2 = chs; i2 < list2.length; i2 += 1) {
    var ch = list2[i2];
    var current2 = this.at(pos, forceU);
    if (current2 === -1 || current2 !== ch) {
      return false;
    }
    pos = this.nextIndex(pos, forceU);
  }
  this.pos = pos;
  return true;
};
pp$1.validateRegExpFlags = function(state) {
  var validFlags = state.validFlags;
  var flags = state.flags;
  var u2 = false;
  var v = false;
  for (var i2 = 0; i2 < flags.length; i2++) {
    var flag = flags.charAt(i2);
    if (validFlags.indexOf(flag) === -1) {
      this.raise(state.start, "Invalid regular expression flag");
    }
    if (flags.indexOf(flag, i2 + 1) > -1) {
      this.raise(state.start, "Duplicate regular expression flag");
    }
    if (flag === "u") {
      u2 = true;
    }
    if (flag === "v") {
      v = true;
    }
  }
  if (this.options.ecmaVersion >= 15 && u2 && v) {
    this.raise(state.start, "Invalid regular expression flag");
  }
};
function hasProp(obj) {
  for (var _2 in obj) {
    return true;
  }
  return false;
}
pp$1.validateRegExpPattern = function(state) {
  this.regexp_pattern(state);
  if (!state.switchN && this.options.ecmaVersion >= 9 && hasProp(state.groupNames)) {
    state.switchN = true;
    this.regexp_pattern(state);
  }
};
pp$1.regexp_pattern = function(state) {
  state.pos = 0;
  state.lastIntValue = 0;
  state.lastStringValue = "";
  state.lastAssertionIsQuantifiable = false;
  state.numCapturingParens = 0;
  state.maxBackReference = 0;
  state.groupNames = /* @__PURE__ */ Object.create(null);
  state.backReferenceNames.length = 0;
  state.branchID = null;
  this.regexp_disjunction(state);
  if (state.pos !== state.source.length) {
    if (state.eat(
      41
      /* ) */
    )) {
      state.raise("Unmatched ')'");
    }
    if (state.eat(
      93
      /* ] */
    ) || state.eat(
      125
      /* } */
    )) {
      state.raise("Lone quantifier brackets");
    }
  }
  if (state.maxBackReference > state.numCapturingParens) {
    state.raise("Invalid escape");
  }
  for (var i2 = 0, list2 = state.backReferenceNames; i2 < list2.length; i2 += 1) {
    var name = list2[i2];
    if (!state.groupNames[name]) {
      state.raise("Invalid named capture referenced");
    }
  }
};
pp$1.regexp_disjunction = function(state) {
  var trackDisjunction = this.options.ecmaVersion >= 16;
  if (trackDisjunction) {
    state.branchID = new BranchID(state.branchID, null);
  }
  this.regexp_alternative(state);
  while (state.eat(
    124
    /* | */
  )) {
    if (trackDisjunction) {
      state.branchID = state.branchID.sibling();
    }
    this.regexp_alternative(state);
  }
  if (trackDisjunction) {
    state.branchID = state.branchID.parent;
  }
  if (this.regexp_eatQuantifier(state, true)) {
    state.raise("Nothing to repeat");
  }
  if (state.eat(
    123
    /* { */
  )) {
    state.raise("Lone quantifier brackets");
  }
};
pp$1.regexp_alternative = function(state) {
  while (state.pos < state.source.length && this.regexp_eatTerm(state)) {
  }
};
pp$1.regexp_eatTerm = function(state) {
  if (this.regexp_eatAssertion(state)) {
    if (state.lastAssertionIsQuantifiable && this.regexp_eatQuantifier(state)) {
      if (state.switchU) {
        state.raise("Invalid quantifier");
      }
    }
    return true;
  }
  if (state.switchU ? this.regexp_eatAtom(state) : this.regexp_eatExtendedAtom(state)) {
    this.regexp_eatQuantifier(state);
    return true;
  }
  return false;
};
pp$1.regexp_eatAssertion = function(state) {
  var start = state.pos;
  state.lastAssertionIsQuantifiable = false;
  if (state.eat(
    94
    /* ^ */
  ) || state.eat(
    36
    /* $ */
  )) {
    return true;
  }
  if (state.eat(
    92
    /* \ */
  )) {
    if (state.eat(
      66
      /* B */
    ) || state.eat(
      98
      /* b */
    )) {
      return true;
    }
    state.pos = start;
  }
  if (state.eat(
    40
    /* ( */
  ) && state.eat(
    63
    /* ? */
  )) {
    var lookbehind = false;
    if (this.options.ecmaVersion >= 9) {
      lookbehind = state.eat(
        60
        /* < */
      );
    }
    if (state.eat(
      61
      /* = */
    ) || state.eat(
      33
      /* ! */
    )) {
      this.regexp_disjunction(state);
      if (!state.eat(
        41
        /* ) */
      )) {
        state.raise("Unterminated group");
      }
      state.lastAssertionIsQuantifiable = !lookbehind;
      return true;
    }
  }
  state.pos = start;
  return false;
};
pp$1.regexp_eatQuantifier = function(state, noError) {
  if (noError === void 0) noError = false;
  if (this.regexp_eatQuantifierPrefix(state, noError)) {
    state.eat(
      63
      /* ? */
    );
    return true;
  }
  return false;
};
pp$1.regexp_eatQuantifierPrefix = function(state, noError) {
  return state.eat(
    42
    /* * */
  ) || state.eat(
    43
    /* + */
  ) || state.eat(
    63
    /* ? */
  ) || this.regexp_eatBracedQuantifier(state, noError);
};
pp$1.regexp_eatBracedQuantifier = function(state, noError) {
  var start = state.pos;
  if (state.eat(
    123
    /* { */
  )) {
    var min = 0, max = -1;
    if (this.regexp_eatDecimalDigits(state)) {
      min = state.lastIntValue;
      if (state.eat(
        44
        /* , */
      ) && this.regexp_eatDecimalDigits(state)) {
        max = state.lastIntValue;
      }
      if (state.eat(
        125
        /* } */
      )) {
        if (max !== -1 && max < min && !noError) {
          state.raise("numbers out of order in {} quantifier");
        }
        return true;
      }
    }
    if (state.switchU && !noError) {
      state.raise("Incomplete quantifier");
    }
    state.pos = start;
  }
  return false;
};
pp$1.regexp_eatAtom = function(state) {
  return this.regexp_eatPatternCharacters(state) || state.eat(
    46
    /* . */
  ) || this.regexp_eatReverseSolidusAtomEscape(state) || this.regexp_eatCharacterClass(state) || this.regexp_eatUncapturingGroup(state) || this.regexp_eatCapturingGroup(state);
};
pp$1.regexp_eatReverseSolidusAtomEscape = function(state) {
  var start = state.pos;
  if (state.eat(
    92
    /* \ */
  )) {
    if (this.regexp_eatAtomEscape(state)) {
      return true;
    }
    state.pos = start;
  }
  return false;
};
pp$1.regexp_eatUncapturingGroup = function(state) {
  var start = state.pos;
  if (state.eat(
    40
    /* ( */
  )) {
    if (state.eat(
      63
      /* ? */
    )) {
      if (this.options.ecmaVersion >= 16) {
        var addModifiers = this.regexp_eatModifiers(state);
        var hasHyphen = state.eat(
          45
          /* - */
        );
        if (addModifiers || hasHyphen) {
          for (var i2 = 0; i2 < addModifiers.length; i2++) {
            var modifier = addModifiers.charAt(i2);
            if (addModifiers.indexOf(modifier, i2 + 1) > -1) {
              state.raise("Duplicate regular expression modifiers");
            }
          }
          if (hasHyphen) {
            var removeModifiers = this.regexp_eatModifiers(state);
            if (!addModifiers && !removeModifiers && state.current() === 58) {
              state.raise("Invalid regular expression modifiers");
            }
            for (var i$1 = 0; i$1 < removeModifiers.length; i$1++) {
              var modifier$1 = removeModifiers.charAt(i$1);
              if (removeModifiers.indexOf(modifier$1, i$1 + 1) > -1 || addModifiers.indexOf(modifier$1) > -1) {
                state.raise("Duplicate regular expression modifiers");
              }
            }
          }
        }
      }
      if (state.eat(
        58
        /* : */
      )) {
        this.regexp_disjunction(state);
        if (state.eat(
          41
          /* ) */
        )) {
          return true;
        }
        state.raise("Unterminated group");
      }
    }
    state.pos = start;
  }
  return false;
};
pp$1.regexp_eatCapturingGroup = function(state) {
  if (state.eat(
    40
    /* ( */
  )) {
    if (this.options.ecmaVersion >= 9) {
      this.regexp_groupSpecifier(state);
    } else if (state.current() === 63) {
      state.raise("Invalid group");
    }
    this.regexp_disjunction(state);
    if (state.eat(
      41
      /* ) */
    )) {
      state.numCapturingParens += 1;
      return true;
    }
    state.raise("Unterminated group");
  }
  return false;
};
pp$1.regexp_eatModifiers = function(state) {
  var modifiers = "";
  var ch = 0;
  while ((ch = state.current()) !== -1 && isRegularExpressionModifier(ch)) {
    modifiers += codePointToString(ch);
    state.advance();
  }
  return modifiers;
};
function isRegularExpressionModifier(ch) {
  return ch === 105 || ch === 109 || ch === 115;
}
pp$1.regexp_eatExtendedAtom = function(state) {
  return state.eat(
    46
    /* . */
  ) || this.regexp_eatReverseSolidusAtomEscape(state) || this.regexp_eatCharacterClass(state) || this.regexp_eatUncapturingGroup(state) || this.regexp_eatCapturingGroup(state) || this.regexp_eatInvalidBracedQuantifier(state) || this.regexp_eatExtendedPatternCharacter(state);
};
pp$1.regexp_eatInvalidBracedQuantifier = function(state) {
  if (this.regexp_eatBracedQuantifier(state, true)) {
    state.raise("Nothing to repeat");
  }
  return false;
};
pp$1.regexp_eatSyntaxCharacter = function(state) {
  var ch = state.current();
  if (isSyntaxCharacter(ch)) {
    state.lastIntValue = ch;
    state.advance();
    return true;
  }
  return false;
};
function isSyntaxCharacter(ch) {
  return ch === 36 || ch >= 40 && ch <= 43 || ch === 46 || ch === 63 || ch >= 91 && ch <= 94 || ch >= 123 && ch <= 125;
}
pp$1.regexp_eatPatternCharacters = function(state) {
  var start = state.pos;
  var ch = 0;
  while ((ch = state.current()) !== -1 && !isSyntaxCharacter(ch)) {
    state.advance();
  }
  return state.pos !== start;
};
pp$1.regexp_eatExtendedPatternCharacter = function(state) {
  var ch = state.current();
  if (ch !== -1 && ch !== 36 && !(ch >= 40 && ch <= 43) && ch !== 46 && ch !== 63 && ch !== 91 && ch !== 94 && ch !== 124) {
    state.advance();
    return true;
  }
  return false;
};
pp$1.regexp_groupSpecifier = function(state) {
  if (state.eat(
    63
    /* ? */
  )) {
    if (!this.regexp_eatGroupName(state)) {
      state.raise("Invalid group");
    }
    var trackDisjunction = this.options.ecmaVersion >= 16;
    var known = state.groupNames[state.lastStringValue];
    if (known) {
      if (trackDisjunction) {
        for (var i2 = 0, list2 = known; i2 < list2.length; i2 += 1) {
          var altID = list2[i2];
          if (!altID.separatedFrom(state.branchID)) {
            state.raise("Duplicate capture group name");
          }
        }
      } else {
        state.raise("Duplicate capture group name");
      }
    }
    if (trackDisjunction) {
      (known || (state.groupNames[state.lastStringValue] = [])).push(state.branchID);
    } else {
      state.groupNames[state.lastStringValue] = true;
    }
  }
};
pp$1.regexp_eatGroupName = function(state) {
  state.lastStringValue = "";
  if (state.eat(
    60
    /* < */
  )) {
    if (this.regexp_eatRegExpIdentifierName(state) && state.eat(
      62
      /* > */
    )) {
      return true;
    }
    state.raise("Invalid capture group name");
  }
  return false;
};
pp$1.regexp_eatRegExpIdentifierName = function(state) {
  state.lastStringValue = "";
  if (this.regexp_eatRegExpIdentifierStart(state)) {
    state.lastStringValue += codePointToString(state.lastIntValue);
    while (this.regexp_eatRegExpIdentifierPart(state)) {
      state.lastStringValue += codePointToString(state.lastIntValue);
    }
    return true;
  }
  return false;
};
pp$1.regexp_eatRegExpIdentifierStart = function(state) {
  var start = state.pos;
  var forceU = this.options.ecmaVersion >= 11;
  var ch = state.current(forceU);
  state.advance(forceU);
  if (ch === 92 && this.regexp_eatRegExpUnicodeEscapeSequence(state, forceU)) {
    ch = state.lastIntValue;
  }
  if (isRegExpIdentifierStart(ch)) {
    state.lastIntValue = ch;
    return true;
  }
  state.pos = start;
  return false;
};
function isRegExpIdentifierStart(ch) {
  return isIdentifierStart(ch, true) || ch === 36 || ch === 95;
}
pp$1.regexp_eatRegExpIdentifierPart = function(state) {
  var start = state.pos;
  var forceU = this.options.ecmaVersion >= 11;
  var ch = state.current(forceU);
  state.advance(forceU);
  if (ch === 92 && this.regexp_eatRegExpUnicodeEscapeSequence(state, forceU)) {
    ch = state.lastIntValue;
  }
  if (isRegExpIdentifierPart(ch)) {
    state.lastIntValue = ch;
    return true;
  }
  state.pos = start;
  return false;
};
function isRegExpIdentifierPart(ch) {
  return isIdentifierChar(ch, true) || ch === 36 || ch === 95 || ch === 8204 || ch === 8205;
}
pp$1.regexp_eatAtomEscape = function(state) {
  if (this.regexp_eatBackReference(state) || this.regexp_eatCharacterClassEscape(state) || this.regexp_eatCharacterEscape(state) || state.switchN && this.regexp_eatKGroupName(state)) {
    return true;
  }
  if (state.switchU) {
    if (state.current() === 99) {
      state.raise("Invalid unicode escape");
    }
    state.raise("Invalid escape");
  }
  return false;
};
pp$1.regexp_eatBackReference = function(state) {
  var start = state.pos;
  if (this.regexp_eatDecimalEscape(state)) {
    var n2 = state.lastIntValue;
    if (state.switchU) {
      if (n2 > state.maxBackReference) {
        state.maxBackReference = n2;
      }
      return true;
    }
    if (n2 <= state.numCapturingParens) {
      return true;
    }
    state.pos = start;
  }
  return false;
};
pp$1.regexp_eatKGroupName = function(state) {
  if (state.eat(
    107
    /* k */
  )) {
    if (this.regexp_eatGroupName(state)) {
      state.backReferenceNames.push(state.lastStringValue);
      return true;
    }
    state.raise("Invalid named reference");
  }
  return false;
};
pp$1.regexp_eatCharacterEscape = function(state) {
  return this.regexp_eatControlEscape(state) || this.regexp_eatCControlLetter(state) || this.regexp_eatZero(state) || this.regexp_eatHexEscapeSequence(state) || this.regexp_eatRegExpUnicodeEscapeSequence(state, false) || !state.switchU && this.regexp_eatLegacyOctalEscapeSequence(state) || this.regexp_eatIdentityEscape(state);
};
pp$1.regexp_eatCControlLetter = function(state) {
  var start = state.pos;
  if (state.eat(
    99
    /* c */
  )) {
    if (this.regexp_eatControlLetter(state)) {
      return true;
    }
    state.pos = start;
  }
  return false;
};
pp$1.regexp_eatZero = function(state) {
  if (state.current() === 48 && !isDecimalDigit(state.lookahead())) {
    state.lastIntValue = 0;
    state.advance();
    return true;
  }
  return false;
};
pp$1.regexp_eatControlEscape = function(state) {
  var ch = state.current();
  if (ch === 116) {
    state.lastIntValue = 9;
    state.advance();
    return true;
  }
  if (ch === 110) {
    state.lastIntValue = 10;
    state.advance();
    return true;
  }
  if (ch === 118) {
    state.lastIntValue = 11;
    state.advance();
    return true;
  }
  if (ch === 102) {
    state.lastIntValue = 12;
    state.advance();
    return true;
  }
  if (ch === 114) {
    state.lastIntValue = 13;
    state.advance();
    return true;
  }
  return false;
};
pp$1.regexp_eatControlLetter = function(state) {
  var ch = state.current();
  if (isControlLetter(ch)) {
    state.lastIntValue = ch % 32;
    state.advance();
    return true;
  }
  return false;
};
function isControlLetter(ch) {
  return ch >= 65 && ch <= 90 || ch >= 97 && ch <= 122;
}
pp$1.regexp_eatRegExpUnicodeEscapeSequence = function(state, forceU) {
  if (forceU === void 0) forceU = false;
  var start = state.pos;
  var switchU = forceU || state.switchU;
  if (state.eat(
    117
    /* u */
  )) {
    if (this.regexp_eatFixedHexDigits(state, 4)) {
      var lead = state.lastIntValue;
      if (switchU && lead >= 55296 && lead <= 56319) {
        var leadSurrogateEnd = state.pos;
        if (state.eat(
          92
          /* \ */
        ) && state.eat(
          117
          /* u */
        ) && this.regexp_eatFixedHexDigits(state, 4)) {
          var trail = state.lastIntValue;
          if (trail >= 56320 && trail <= 57343) {
            state.lastIntValue = (lead - 55296) * 1024 + (trail - 56320) + 65536;
            return true;
          }
        }
        state.pos = leadSurrogateEnd;
        state.lastIntValue = lead;
      }
      return true;
    }
    if (switchU && state.eat(
      123
      /* { */
    ) && this.regexp_eatHexDigits(state) && state.eat(
      125
      /* } */
    ) && isValidUnicode(state.lastIntValue)) {
      return true;
    }
    if (switchU) {
      state.raise("Invalid unicode escape");
    }
    state.pos = start;
  }
  return false;
};
function isValidUnicode(ch) {
  return ch >= 0 && ch <= 1114111;
}
pp$1.regexp_eatIdentityEscape = function(state) {
  if (state.switchU) {
    if (this.regexp_eatSyntaxCharacter(state)) {
      return true;
    }
    if (state.eat(
      47
      /* / */
    )) {
      state.lastIntValue = 47;
      return true;
    }
    return false;
  }
  var ch = state.current();
  if (ch !== 99 && (!state.switchN || ch !== 107)) {
    state.lastIntValue = ch;
    state.advance();
    return true;
  }
  return false;
};
pp$1.regexp_eatDecimalEscape = function(state) {
  state.lastIntValue = 0;
  var ch = state.current();
  if (ch >= 49 && ch <= 57) {
    do {
      state.lastIntValue = 10 * state.lastIntValue + (ch - 48);
      state.advance();
    } while ((ch = state.current()) >= 48 && ch <= 57);
    return true;
  }
  return false;
};
var CharSetNone = 0;
var CharSetOk = 1;
var CharSetString = 2;
pp$1.regexp_eatCharacterClassEscape = function(state) {
  var ch = state.current();
  if (isCharacterClassEscape(ch)) {
    state.lastIntValue = -1;
    state.advance();
    return CharSetOk;
  }
  var negate = false;
  if (state.switchU && this.options.ecmaVersion >= 9 && ((negate = ch === 80) || ch === 112)) {
    state.lastIntValue = -1;
    state.advance();
    var result;
    if (state.eat(
      123
      /* { */
    ) && (result = this.regexp_eatUnicodePropertyValueExpression(state)) && state.eat(
      125
      /* } */
    )) {
      if (negate && result === CharSetString) {
        state.raise("Invalid property name");
      }
      return result;
    }
    state.raise("Invalid property name");
  }
  return CharSetNone;
};
function isCharacterClassEscape(ch) {
  return ch === 100 || ch === 68 || ch === 115 || ch === 83 || ch === 119 || ch === 87;
}
pp$1.regexp_eatUnicodePropertyValueExpression = function(state) {
  var start = state.pos;
  if (this.regexp_eatUnicodePropertyName(state) && state.eat(
    61
    /* = */
  )) {
    var name = state.lastStringValue;
    if (this.regexp_eatUnicodePropertyValue(state)) {
      var value = state.lastStringValue;
      this.regexp_validateUnicodePropertyNameAndValue(state, name, value);
      return CharSetOk;
    }
  }
  state.pos = start;
  if (this.regexp_eatLoneUnicodePropertyNameOrValue(state)) {
    var nameOrValue = state.lastStringValue;
    return this.regexp_validateUnicodePropertyNameOrValue(state, nameOrValue);
  }
  return CharSetNone;
};
pp$1.regexp_validateUnicodePropertyNameAndValue = function(state, name, value) {
  if (!hasOwn(state.unicodeProperties.nonBinary, name)) {
    state.raise("Invalid property name");
  }
  if (!state.unicodeProperties.nonBinary[name].test(value)) {
    state.raise("Invalid property value");
  }
};
pp$1.regexp_validateUnicodePropertyNameOrValue = function(state, nameOrValue) {
  if (state.unicodeProperties.binary.test(nameOrValue)) {
    return CharSetOk;
  }
  if (state.switchV && state.unicodeProperties.binaryOfStrings.test(nameOrValue)) {
    return CharSetString;
  }
  state.raise("Invalid property name");
};
pp$1.regexp_eatUnicodePropertyName = function(state) {
  var ch = 0;
  state.lastStringValue = "";
  while (isUnicodePropertyNameCharacter(ch = state.current())) {
    state.lastStringValue += codePointToString(ch);
    state.advance();
  }
  return state.lastStringValue !== "";
};
function isUnicodePropertyNameCharacter(ch) {
  return isControlLetter(ch) || ch === 95;
}
pp$1.regexp_eatUnicodePropertyValue = function(state) {
  var ch = 0;
  state.lastStringValue = "";
  while (isUnicodePropertyValueCharacter(ch = state.current())) {
    state.lastStringValue += codePointToString(ch);
    state.advance();
  }
  return state.lastStringValue !== "";
};
function isUnicodePropertyValueCharacter(ch) {
  return isUnicodePropertyNameCharacter(ch) || isDecimalDigit(ch);
}
pp$1.regexp_eatLoneUnicodePropertyNameOrValue = function(state) {
  return this.regexp_eatUnicodePropertyValue(state);
};
pp$1.regexp_eatCharacterClass = function(state) {
  if (state.eat(
    91
    /* [ */
  )) {
    var negate = state.eat(
      94
      /* ^ */
    );
    var result = this.regexp_classContents(state);
    if (!state.eat(
      93
      /* ] */
    )) {
      state.raise("Unterminated character class");
    }
    if (negate && result === CharSetString) {
      state.raise("Negated character class may contain strings");
    }
    return true;
  }
  return false;
};
pp$1.regexp_classContents = function(state) {
  if (state.current() === 93) {
    return CharSetOk;
  }
  if (state.switchV) {
    return this.regexp_classSetExpression(state);
  }
  this.regexp_nonEmptyClassRanges(state);
  return CharSetOk;
};
pp$1.regexp_nonEmptyClassRanges = function(state) {
  while (this.regexp_eatClassAtom(state)) {
    var left = state.lastIntValue;
    if (state.eat(
      45
      /* - */
    ) && this.regexp_eatClassAtom(state)) {
      var right = state.lastIntValue;
      if (state.switchU && (left === -1 || right === -1)) {
        state.raise("Invalid character class");
      }
      if (left !== -1 && right !== -1 && left > right) {
        state.raise("Range out of order in character class");
      }
    }
  }
};
pp$1.regexp_eatClassAtom = function(state) {
  var start = state.pos;
  if (state.eat(
    92
    /* \ */
  )) {
    if (this.regexp_eatClassEscape(state)) {
      return true;
    }
    if (state.switchU) {
      var ch$1 = state.current();
      if (ch$1 === 99 || isOctalDigit(ch$1)) {
        state.raise("Invalid class escape");
      }
      state.raise("Invalid escape");
    }
    state.pos = start;
  }
  var ch = state.current();
  if (ch !== 93) {
    state.lastIntValue = ch;
    state.advance();
    return true;
  }
  return false;
};
pp$1.regexp_eatClassEscape = function(state) {
  var start = state.pos;
  if (state.eat(
    98
    /* b */
  )) {
    state.lastIntValue = 8;
    return true;
  }
  if (state.switchU && state.eat(
    45
    /* - */
  )) {
    state.lastIntValue = 45;
    return true;
  }
  if (!state.switchU && state.eat(
    99
    /* c */
  )) {
    if (this.regexp_eatClassControlLetter(state)) {
      return true;
    }
    state.pos = start;
  }
  return this.regexp_eatCharacterClassEscape(state) || this.regexp_eatCharacterEscape(state);
};
pp$1.regexp_classSetExpression = function(state) {
  var result = CharSetOk, subResult;
  if (this.regexp_eatClassSetRange(state)) ;
  else if (subResult = this.regexp_eatClassSetOperand(state)) {
    if (subResult === CharSetString) {
      result = CharSetString;
    }
    var start = state.pos;
    while (state.eatChars(
      [38, 38]
      /* && */
    )) {
      if (state.current() !== 38 && (subResult = this.regexp_eatClassSetOperand(state))) {
        if (subResult !== CharSetString) {
          result = CharSetOk;
        }
        continue;
      }
      state.raise("Invalid character in character class");
    }
    if (start !== state.pos) {
      return result;
    }
    while (state.eatChars(
      [45, 45]
      /* -- */
    )) {
      if (this.regexp_eatClassSetOperand(state)) {
        continue;
      }
      state.raise("Invalid character in character class");
    }
    if (start !== state.pos) {
      return result;
    }
  } else {
    state.raise("Invalid character in character class");
  }
  for (; ; ) {
    if (this.regexp_eatClassSetRange(state)) {
      continue;
    }
    subResult = this.regexp_eatClassSetOperand(state);
    if (!subResult) {
      return result;
    }
    if (subResult === CharSetString) {
      result = CharSetString;
    }
  }
};
pp$1.regexp_eatClassSetRange = function(state) {
  var start = state.pos;
  if (this.regexp_eatClassSetCharacter(state)) {
    var left = state.lastIntValue;
    if (state.eat(
      45
      /* - */
    ) && this.regexp_eatClassSetCharacter(state)) {
      var right = state.lastIntValue;
      if (left !== -1 && right !== -1 && left > right) {
        state.raise("Range out of order in character class");
      }
      return true;
    }
    state.pos = start;
  }
  return false;
};
pp$1.regexp_eatClassSetOperand = function(state) {
  if (this.regexp_eatClassSetCharacter(state)) {
    return CharSetOk;
  }
  return this.regexp_eatClassStringDisjunction(state) || this.regexp_eatNestedClass(state);
};
pp$1.regexp_eatNestedClass = function(state) {
  var start = state.pos;
  if (state.eat(
    91
    /* [ */
  )) {
    var negate = state.eat(
      94
      /* ^ */
    );
    var result = this.regexp_classContents(state);
    if (state.eat(
      93
      /* ] */
    )) {
      if (negate && result === CharSetString) {
        state.raise("Negated character class may contain strings");
      }
      return result;
    }
    state.pos = start;
  }
  if (state.eat(
    92
    /* \ */
  )) {
    var result$1 = this.regexp_eatCharacterClassEscape(state);
    if (result$1) {
      return result$1;
    }
    state.pos = start;
  }
  return null;
};
pp$1.regexp_eatClassStringDisjunction = function(state) {
  var start = state.pos;
  if (state.eatChars(
    [92, 113]
    /* \q */
  )) {
    if (state.eat(
      123
      /* { */
    )) {
      var result = this.regexp_classStringDisjunctionContents(state);
      if (state.eat(
        125
        /* } */
      )) {
        return result;
      }
    } else {
      state.raise("Invalid escape");
    }
    state.pos = start;
  }
  return null;
};
pp$1.regexp_classStringDisjunctionContents = function(state) {
  var result = this.regexp_classString(state);
  while (state.eat(
    124
    /* | */
  )) {
    if (this.regexp_classString(state) === CharSetString) {
      result = CharSetString;
    }
  }
  return result;
};
pp$1.regexp_classString = function(state) {
  var count = 0;
  while (this.regexp_eatClassSetCharacter(state)) {
    count++;
  }
  return count === 1 ? CharSetOk : CharSetString;
};
pp$1.regexp_eatClassSetCharacter = function(state) {
  var start = state.pos;
  if (state.eat(
    92
    /* \ */
  )) {
    if (this.regexp_eatCharacterEscape(state) || this.regexp_eatClassSetReservedPunctuator(state)) {
      return true;
    }
    if (state.eat(
      98
      /* b */
    )) {
      state.lastIntValue = 8;
      return true;
    }
    state.pos = start;
    return false;
  }
  var ch = state.current();
  if (ch < 0 || ch === state.lookahead() && isClassSetReservedDoublePunctuatorCharacter(ch)) {
    return false;
  }
  if (isClassSetSyntaxCharacter(ch)) {
    return false;
  }
  state.advance();
  state.lastIntValue = ch;
  return true;
};
function isClassSetReservedDoublePunctuatorCharacter(ch) {
  return ch === 33 || ch >= 35 && ch <= 38 || ch >= 42 && ch <= 44 || ch === 46 || ch >= 58 && ch <= 64 || ch === 94 || ch === 96 || ch === 126;
}
function isClassSetSyntaxCharacter(ch) {
  return ch === 40 || ch === 41 || ch === 45 || ch === 47 || ch >= 91 && ch <= 93 || ch >= 123 && ch <= 125;
}
pp$1.regexp_eatClassSetReservedPunctuator = function(state) {
  var ch = state.current();
  if (isClassSetReservedPunctuator(ch)) {
    state.lastIntValue = ch;
    state.advance();
    return true;
  }
  return false;
};
function isClassSetReservedPunctuator(ch) {
  return ch === 33 || ch === 35 || ch === 37 || ch === 38 || ch === 44 || ch === 45 || ch >= 58 && ch <= 62 || ch === 64 || ch === 96 || ch === 126;
}
pp$1.regexp_eatClassControlLetter = function(state) {
  var ch = state.current();
  if (isDecimalDigit(ch) || ch === 95) {
    state.lastIntValue = ch % 32;
    state.advance();
    return true;
  }
  return false;
};
pp$1.regexp_eatHexEscapeSequence = function(state) {
  var start = state.pos;
  if (state.eat(
    120
    /* x */
  )) {
    if (this.regexp_eatFixedHexDigits(state, 2)) {
      return true;
    }
    if (state.switchU) {
      state.raise("Invalid escape");
    }
    state.pos = start;
  }
  return false;
};
pp$1.regexp_eatDecimalDigits = function(state) {
  var start = state.pos;
  var ch = 0;
  state.lastIntValue = 0;
  while (isDecimalDigit(ch = state.current())) {
    state.lastIntValue = 10 * state.lastIntValue + (ch - 48);
    state.advance();
  }
  return state.pos !== start;
};
function isDecimalDigit(ch) {
  return ch >= 48 && ch <= 57;
}
pp$1.regexp_eatHexDigits = function(state) {
  var start = state.pos;
  var ch = 0;
  state.lastIntValue = 0;
  while (isHexDigit(ch = state.current())) {
    state.lastIntValue = 16 * state.lastIntValue + hexToInt(ch);
    state.advance();
  }
  return state.pos !== start;
};
function isHexDigit(ch) {
  return ch >= 48 && ch <= 57 || ch >= 65 && ch <= 70 || ch >= 97 && ch <= 102;
}
function hexToInt(ch) {
  if (ch >= 65 && ch <= 70) {
    return 10 + (ch - 65);
  }
  if (ch >= 97 && ch <= 102) {
    return 10 + (ch - 97);
  }
  return ch - 48;
}
pp$1.regexp_eatLegacyOctalEscapeSequence = function(state) {
  if (this.regexp_eatOctalDigit(state)) {
    var n1 = state.lastIntValue;
    if (this.regexp_eatOctalDigit(state)) {
      var n2 = state.lastIntValue;
      if (n1 <= 3 && this.regexp_eatOctalDigit(state)) {
        state.lastIntValue = n1 * 64 + n2 * 8 + state.lastIntValue;
      } else {
        state.lastIntValue = n1 * 8 + n2;
      }
    } else {
      state.lastIntValue = n1;
    }
    return true;
  }
  return false;
};
pp$1.regexp_eatOctalDigit = function(state) {
  var ch = state.current();
  if (isOctalDigit(ch)) {
    state.lastIntValue = ch - 48;
    state.advance();
    return true;
  }
  state.lastIntValue = 0;
  return false;
};
function isOctalDigit(ch) {
  return ch >= 48 && ch <= 55;
}
pp$1.regexp_eatFixedHexDigits = function(state, length) {
  var start = state.pos;
  state.lastIntValue = 0;
  for (var i2 = 0; i2 < length; ++i2) {
    var ch = state.current();
    if (!isHexDigit(ch)) {
      state.pos = start;
      return false;
    }
    state.lastIntValue = 16 * state.lastIntValue + hexToInt(ch);
    state.advance();
  }
  return true;
};
var Token = function Token2(p2) {
  this.type = p2.type;
  this.value = p2.value;
  this.start = p2.start;
  this.end = p2.end;
  if (p2.options.locations) {
    this.loc = new SourceLocation(p2, p2.startLoc, p2.endLoc);
  }
  if (p2.options.ranges) {
    this.range = [p2.start, p2.end];
  }
};
var pp = Parser.prototype;
pp.next = function(ignoreEscapeSequenceInKeyword) {
  if (!ignoreEscapeSequenceInKeyword && this.type.keyword && this.containsEsc) {
    this.raiseRecoverable(this.start, "Escape sequence in keyword " + this.type.keyword);
  }
  if (this.options.onToken) {
    this.options.onToken(new Token(this));
  }
  this.lastTokEnd = this.end;
  this.lastTokStart = this.start;
  this.lastTokEndLoc = this.endLoc;
  this.lastTokStartLoc = this.startLoc;
  this.nextToken();
};
pp.getToken = function() {
  this.next();
  return new Token(this);
};
if (typeof Symbol !== "undefined") {
  pp[Symbol.iterator] = function() {
    var this$1$1 = this;
    return {
      next: function() {
        var token = this$1$1.getToken();
        return {
          done: token.type === types$1.eof,
          value: token
        };
      }
    };
  };
}
pp.nextToken = function() {
  var curContext = this.curContext();
  if (!curContext || !curContext.preserveSpace) {
    this.skipSpace();
  }
  this.start = this.pos;
  if (this.options.locations) {
    this.startLoc = this.curPosition();
  }
  if (this.pos >= this.input.length) {
    return this.finishToken(types$1.eof);
  }
  if (curContext.override) {
    return curContext.override(this);
  } else {
    this.readToken(this.fullCharCodeAtPos());
  }
};
pp.readToken = function(code) {
  if (isIdentifierStart(code, this.options.ecmaVersion >= 6) || code === 92) {
    return this.readWord();
  }
  return this.getTokenFromCode(code);
};
pp.fullCharCodeAtPos = function() {
  var code = this.input.charCodeAt(this.pos);
  if (code <= 55295 || code >= 56320) {
    return code;
  }
  var next = this.input.charCodeAt(this.pos + 1);
  return next <= 56319 || next >= 57344 ? code : (code << 10) + next - 56613888;
};
pp.skipBlockComment = function() {
  var startLoc = this.options.onComment && this.curPosition();
  var start = this.pos, end = this.input.indexOf("*/", this.pos += 2);
  if (end === -1) {
    this.raise(this.pos - 2, "Unterminated comment");
  }
  this.pos = end + 2;
  if (this.options.locations) {
    for (var nextBreak = void 0, pos = start; (nextBreak = nextLineBreak(this.input, pos, this.pos)) > -1; ) {
      ++this.curLine;
      pos = this.lineStart = nextBreak;
    }
  }
  if (this.options.onComment) {
    this.options.onComment(
      true,
      this.input.slice(start + 2, end),
      start,
      this.pos,
      startLoc,
      this.curPosition()
    );
  }
};
pp.skipLineComment = function(startSkip) {
  var start = this.pos;
  var startLoc = this.options.onComment && this.curPosition();
  var ch = this.input.charCodeAt(this.pos += startSkip);
  while (this.pos < this.input.length && !isNewLine(ch)) {
    ch = this.input.charCodeAt(++this.pos);
  }
  if (this.options.onComment) {
    this.options.onComment(
      false,
      this.input.slice(start + startSkip, this.pos),
      start,
      this.pos,
      startLoc,
      this.curPosition()
    );
  }
};
pp.skipSpace = function() {
  loop: while (this.pos < this.input.length) {
    var ch = this.input.charCodeAt(this.pos);
    switch (ch) {
      case 32:
      case 160:
        ++this.pos;
        break;
      case 13:
        if (this.input.charCodeAt(this.pos + 1) === 10) {
          ++this.pos;
        }
      case 10:
      case 8232:
      case 8233:
        ++this.pos;
        if (this.options.locations) {
          ++this.curLine;
          this.lineStart = this.pos;
        }
        break;
      case 47:
        switch (this.input.charCodeAt(this.pos + 1)) {
          case 42:
            this.skipBlockComment();
            break;
          case 47:
            this.skipLineComment(2);
            break;
          default:
            break loop;
        }
        break;
      default:
        if (ch > 8 && ch < 14 || ch >= 5760 && nonASCIIwhitespace.test(String.fromCharCode(ch))) {
          ++this.pos;
        } else {
          break loop;
        }
    }
  }
};
pp.finishToken = function(type, val) {
  this.end = this.pos;
  if (this.options.locations) {
    this.endLoc = this.curPosition();
  }
  var prevType = this.type;
  this.type = type;
  this.value = val;
  this.updateContext(prevType);
};
pp.readToken_dot = function() {
  var next = this.input.charCodeAt(this.pos + 1);
  if (next >= 48 && next <= 57) {
    return this.readNumber(true);
  }
  var next2 = this.input.charCodeAt(this.pos + 2);
  if (this.options.ecmaVersion >= 6 && next === 46 && next2 === 46) {
    this.pos += 3;
    return this.finishToken(types$1.ellipsis);
  } else {
    ++this.pos;
    return this.finishToken(types$1.dot);
  }
};
pp.readToken_slash = function() {
  var next = this.input.charCodeAt(this.pos + 1);
  if (this.exprAllowed) {
    ++this.pos;
    return this.readRegexp();
  }
  if (next === 61) {
    return this.finishOp(types$1.assign, 2);
  }
  return this.finishOp(types$1.slash, 1);
};
pp.readToken_mult_modulo_exp = function(code) {
  var next = this.input.charCodeAt(this.pos + 1);
  var size = 1;
  var tokentype = code === 42 ? types$1.star : types$1.modulo;
  if (this.options.ecmaVersion >= 7 && code === 42 && next === 42) {
    ++size;
    tokentype = types$1.starstar;
    next = this.input.charCodeAt(this.pos + 2);
  }
  if (next === 61) {
    return this.finishOp(types$1.assign, size + 1);
  }
  return this.finishOp(tokentype, size);
};
pp.readToken_pipe_amp = function(code) {
  var next = this.input.charCodeAt(this.pos + 1);
  if (next === code) {
    if (this.options.ecmaVersion >= 12) {
      var next2 = this.input.charCodeAt(this.pos + 2);
      if (next2 === 61) {
        return this.finishOp(types$1.assign, 3);
      }
    }
    return this.finishOp(code === 124 ? types$1.logicalOR : types$1.logicalAND, 2);
  }
  if (next === 61) {
    return this.finishOp(types$1.assign, 2);
  }
  return this.finishOp(code === 124 ? types$1.bitwiseOR : types$1.bitwiseAND, 1);
};
pp.readToken_caret = function() {
  var next = this.input.charCodeAt(this.pos + 1);
  if (next === 61) {
    return this.finishOp(types$1.assign, 2);
  }
  return this.finishOp(types$1.bitwiseXOR, 1);
};
pp.readToken_plus_min = function(code) {
  var next = this.input.charCodeAt(this.pos + 1);
  if (next === code) {
    if (next === 45 && !this.inModule && this.input.charCodeAt(this.pos + 2) === 62 && (this.lastTokEnd === 0 || lineBreak.test(this.input.slice(this.lastTokEnd, this.pos)))) {
      this.skipLineComment(3);
      this.skipSpace();
      return this.nextToken();
    }
    return this.finishOp(types$1.incDec, 2);
  }
  if (next === 61) {
    return this.finishOp(types$1.assign, 2);
  }
  return this.finishOp(types$1.plusMin, 1);
};
pp.readToken_lt_gt = function(code) {
  var next = this.input.charCodeAt(this.pos + 1);
  var size = 1;
  if (next === code) {
    size = code === 62 && this.input.charCodeAt(this.pos + 2) === 62 ? 3 : 2;
    if (this.input.charCodeAt(this.pos + size) === 61) {
      return this.finishOp(types$1.assign, size + 1);
    }
    return this.finishOp(types$1.bitShift, size);
  }
  if (next === 33 && code === 60 && !this.inModule && this.input.charCodeAt(this.pos + 2) === 45 && this.input.charCodeAt(this.pos + 3) === 45) {
    this.skipLineComment(4);
    this.skipSpace();
    return this.nextToken();
  }
  if (next === 61) {
    size = 2;
  }
  return this.finishOp(types$1.relational, size);
};
pp.readToken_eq_excl = function(code) {
  var next = this.input.charCodeAt(this.pos + 1);
  if (next === 61) {
    return this.finishOp(types$1.equality, this.input.charCodeAt(this.pos + 2) === 61 ? 3 : 2);
  }
  if (code === 61 && next === 62 && this.options.ecmaVersion >= 6) {
    this.pos += 2;
    return this.finishToken(types$1.arrow);
  }
  return this.finishOp(code === 61 ? types$1.eq : types$1.prefix, 1);
};
pp.readToken_question = function() {
  var ecmaVersion2 = this.options.ecmaVersion;
  if (ecmaVersion2 >= 11) {
    var next = this.input.charCodeAt(this.pos + 1);
    if (next === 46) {
      var next2 = this.input.charCodeAt(this.pos + 2);
      if (next2 < 48 || next2 > 57) {
        return this.finishOp(types$1.questionDot, 2);
      }
    }
    if (next === 63) {
      if (ecmaVersion2 >= 12) {
        var next2$1 = this.input.charCodeAt(this.pos + 2);
        if (next2$1 === 61) {
          return this.finishOp(types$1.assign, 3);
        }
      }
      return this.finishOp(types$1.coalesce, 2);
    }
  }
  return this.finishOp(types$1.question, 1);
};
pp.readToken_numberSign = function() {
  var ecmaVersion2 = this.options.ecmaVersion;
  var code = 35;
  if (ecmaVersion2 >= 13) {
    ++this.pos;
    code = this.fullCharCodeAtPos();
    if (isIdentifierStart(code, true) || code === 92) {
      return this.finishToken(types$1.privateId, this.readWord1());
    }
  }
  this.raise(this.pos, "Unexpected character '" + codePointToString(code) + "'");
};
pp.getTokenFromCode = function(code) {
  switch (code) {
    // The interpretation of a dot depends on whether it is followed
    // by a digit or another two dots.
    case 46:
      return this.readToken_dot();
    // Punctuation tokens.
    case 40:
      ++this.pos;
      return this.finishToken(types$1.parenL);
    case 41:
      ++this.pos;
      return this.finishToken(types$1.parenR);
    case 59:
      ++this.pos;
      return this.finishToken(types$1.semi);
    case 44:
      ++this.pos;
      return this.finishToken(types$1.comma);
    case 91:
      ++this.pos;
      return this.finishToken(types$1.bracketL);
    case 93:
      ++this.pos;
      return this.finishToken(types$1.bracketR);
    case 123:
      ++this.pos;
      return this.finishToken(types$1.braceL);
    case 125:
      ++this.pos;
      return this.finishToken(types$1.braceR);
    case 58:
      ++this.pos;
      return this.finishToken(types$1.colon);
    case 96:
      if (this.options.ecmaVersion < 6) {
        break;
      }
      ++this.pos;
      return this.finishToken(types$1.backQuote);
    case 48:
      var next = this.input.charCodeAt(this.pos + 1);
      if (next === 120 || next === 88) {
        return this.readRadixNumber(16);
      }
      if (this.options.ecmaVersion >= 6) {
        if (next === 111 || next === 79) {
          return this.readRadixNumber(8);
        }
        if (next === 98 || next === 66) {
          return this.readRadixNumber(2);
        }
      }
    // Anything else beginning with a digit is an integer, octal
    // number, or float.
    case 49:
    case 50:
    case 51:
    case 52:
    case 53:
    case 54:
    case 55:
    case 56:
    case 57:
      return this.readNumber(false);
    // Quotes produce strings.
    case 34:
    case 39:
      return this.readString(code);
    // Operators are parsed inline in tiny state machines. '=' (61) is
    // often referred to. `finishOp` simply skips the amount of
    // characters it is given as second argument, and returns a token
    // of the type given by its first argument.
    case 47:
      return this.readToken_slash();
    case 37:
    case 42:
      return this.readToken_mult_modulo_exp(code);
    case 124:
    case 38:
      return this.readToken_pipe_amp(code);
    case 94:
      return this.readToken_caret();
    case 43:
    case 45:
      return this.readToken_plus_min(code);
    case 60:
    case 62:
      return this.readToken_lt_gt(code);
    case 61:
    case 33:
      return this.readToken_eq_excl(code);
    case 63:
      return this.readToken_question();
    case 126:
      return this.finishOp(types$1.prefix, 1);
    case 35:
      return this.readToken_numberSign();
  }
  this.raise(this.pos, "Unexpected character '" + codePointToString(code) + "'");
};
pp.finishOp = function(type, size) {
  var str = this.input.slice(this.pos, this.pos + size);
  this.pos += size;
  return this.finishToken(type, str);
};
pp.readRegexp = function() {
  var escaped, inClass, start = this.pos;
  for (; ; ) {
    if (this.pos >= this.input.length) {
      this.raise(start, "Unterminated regular expression");
    }
    var ch = this.input.charAt(this.pos);
    if (lineBreak.test(ch)) {
      this.raise(start, "Unterminated regular expression");
    }
    if (!escaped) {
      if (ch === "[") {
        inClass = true;
      } else if (ch === "]" && inClass) {
        inClass = false;
      } else if (ch === "/" && !inClass) {
        break;
      }
      escaped = ch === "\\";
    } else {
      escaped = false;
    }
    ++this.pos;
  }
  var pattern = this.input.slice(start, this.pos);
  ++this.pos;
  var flagsStart = this.pos;
  var flags = this.readWord1();
  if (this.containsEsc) {
    this.unexpected(flagsStart);
  }
  var state = this.regexpState || (this.regexpState = new RegExpValidationState(this));
  state.reset(start, pattern, flags);
  this.validateRegExpFlags(state);
  this.validateRegExpPattern(state);
  var value = null;
  try {
    value = new RegExp(pattern, flags);
  } catch (e2) {
  }
  return this.finishToken(types$1.regexp, { pattern, flags, value });
};
pp.readInt = function(radix, len, maybeLegacyOctalNumericLiteral) {
  var allowSeparators = this.options.ecmaVersion >= 12 && len === void 0;
  var isLegacyOctalNumericLiteral = maybeLegacyOctalNumericLiteral && this.input.charCodeAt(this.pos) === 48;
  var start = this.pos, total = 0, lastCode = 0;
  for (var i2 = 0, e2 = len == null ? Infinity : len; i2 < e2; ++i2, ++this.pos) {
    var code = this.input.charCodeAt(this.pos), val = void 0;
    if (allowSeparators && code === 95) {
      if (isLegacyOctalNumericLiteral) {
        this.raiseRecoverable(this.pos, "Numeric separator is not allowed in legacy octal numeric literals");
      }
      if (lastCode === 95) {
        this.raiseRecoverable(this.pos, "Numeric separator must be exactly one underscore");
      }
      if (i2 === 0) {
        this.raiseRecoverable(this.pos, "Numeric separator is not allowed at the first of digits");
      }
      lastCode = code;
      continue;
    }
    if (code >= 97) {
      val = code - 97 + 10;
    } else if (code >= 65) {
      val = code - 65 + 10;
    } else if (code >= 48 && code <= 57) {
      val = code - 48;
    } else {
      val = Infinity;
    }
    if (val >= radix) {
      break;
    }
    lastCode = code;
    total = total * radix + val;
  }
  if (allowSeparators && lastCode === 95) {
    this.raiseRecoverable(this.pos - 1, "Numeric separator is not allowed at the last of digits");
  }
  if (this.pos === start || len != null && this.pos - start !== len) {
    return null;
  }
  return total;
};
function stringToNumber(str, isLegacyOctalNumericLiteral) {
  if (isLegacyOctalNumericLiteral) {
    return parseInt(str, 8);
  }
  return parseFloat(str.replace(/_/g, ""));
}
function stringToBigInt(str) {
  if (typeof BigInt !== "function") {
    return null;
  }
  return BigInt(str.replace(/_/g, ""));
}
pp.readRadixNumber = function(radix) {
  var start = this.pos;
  this.pos += 2;
  var val = this.readInt(radix);
  if (val == null) {
    this.raise(this.start + 2, "Expected number in radix " + radix);
  }
  if (this.options.ecmaVersion >= 11 && this.input.charCodeAt(this.pos) === 110) {
    val = stringToBigInt(this.input.slice(start, this.pos));
    ++this.pos;
  } else if (isIdentifierStart(this.fullCharCodeAtPos())) {
    this.raise(this.pos, "Identifier directly after number");
  }
  return this.finishToken(types$1.num, val);
};
pp.readNumber = function(startsWithDot) {
  var start = this.pos;
  if (!startsWithDot && this.readInt(10, void 0, true) === null) {
    this.raise(start, "Invalid number");
  }
  var octal = this.pos - start >= 2 && this.input.charCodeAt(start) === 48;
  if (octal && this.strict) {
    this.raise(start, "Invalid number");
  }
  var next = this.input.charCodeAt(this.pos);
  if (!octal && !startsWithDot && this.options.ecmaVersion >= 11 && next === 110) {
    var val$1 = stringToBigInt(this.input.slice(start, this.pos));
    ++this.pos;
    if (isIdentifierStart(this.fullCharCodeAtPos())) {
      this.raise(this.pos, "Identifier directly after number");
    }
    return this.finishToken(types$1.num, val$1);
  }
  if (octal && /[89]/.test(this.input.slice(start, this.pos))) {
    octal = false;
  }
  if (next === 46 && !octal) {
    ++this.pos;
    this.readInt(10);
    next = this.input.charCodeAt(this.pos);
  }
  if ((next === 69 || next === 101) && !octal) {
    next = this.input.charCodeAt(++this.pos);
    if (next === 43 || next === 45) {
      ++this.pos;
    }
    if (this.readInt(10) === null) {
      this.raise(start, "Invalid number");
    }
  }
  if (isIdentifierStart(this.fullCharCodeAtPos())) {
    this.raise(this.pos, "Identifier directly after number");
  }
  var val = stringToNumber(this.input.slice(start, this.pos), octal);
  return this.finishToken(types$1.num, val);
};
pp.readCodePoint = function() {
  var ch = this.input.charCodeAt(this.pos), code;
  if (ch === 123) {
    if (this.options.ecmaVersion < 6) {
      this.unexpected();
    }
    var codePos = ++this.pos;
    code = this.readHexChar(this.input.indexOf("}", this.pos) - this.pos);
    ++this.pos;
    if (code > 1114111) {
      this.invalidStringToken(codePos, "Code point out of bounds");
    }
  } else {
    code = this.readHexChar(4);
  }
  return code;
};
pp.readString = function(quote) {
  var out = "", chunkStart = ++this.pos;
  for (; ; ) {
    if (this.pos >= this.input.length) {
      this.raise(this.start, "Unterminated string constant");
    }
    var ch = this.input.charCodeAt(this.pos);
    if (ch === quote) {
      break;
    }
    if (ch === 92) {
      out += this.input.slice(chunkStart, this.pos);
      out += this.readEscapedChar(false);
      chunkStart = this.pos;
    } else if (ch === 8232 || ch === 8233) {
      if (this.options.ecmaVersion < 10) {
        this.raise(this.start, "Unterminated string constant");
      }
      ++this.pos;
      if (this.options.locations) {
        this.curLine++;
        this.lineStart = this.pos;
      }
    } else {
      if (isNewLine(ch)) {
        this.raise(this.start, "Unterminated string constant");
      }
      ++this.pos;
    }
  }
  out += this.input.slice(chunkStart, this.pos++);
  return this.finishToken(types$1.string, out);
};
var INVALID_TEMPLATE_ESCAPE_ERROR = {};
pp.tryReadTemplateToken = function() {
  this.inTemplateElement = true;
  try {
    this.readTmplToken();
  } catch (err) {
    if (err === INVALID_TEMPLATE_ESCAPE_ERROR) {
      this.readInvalidTemplateToken();
    } else {
      throw err;
    }
  }
  this.inTemplateElement = false;
};
pp.invalidStringToken = function(position, message) {
  if (this.inTemplateElement && this.options.ecmaVersion >= 9) {
    throw INVALID_TEMPLATE_ESCAPE_ERROR;
  } else {
    this.raise(position, message);
  }
};
pp.readTmplToken = function() {
  var out = "", chunkStart = this.pos;
  for (; ; ) {
    if (this.pos >= this.input.length) {
      this.raise(this.start, "Unterminated template");
    }
    var ch = this.input.charCodeAt(this.pos);
    if (ch === 96 || ch === 36 && this.input.charCodeAt(this.pos + 1) === 123) {
      if (this.pos === this.start && (this.type === types$1.template || this.type === types$1.invalidTemplate)) {
        if (ch === 36) {
          this.pos += 2;
          return this.finishToken(types$1.dollarBraceL);
        } else {
          ++this.pos;
          return this.finishToken(types$1.backQuote);
        }
      }
      out += this.input.slice(chunkStart, this.pos);
      return this.finishToken(types$1.template, out);
    }
    if (ch === 92) {
      out += this.input.slice(chunkStart, this.pos);
      out += this.readEscapedChar(true);
      chunkStart = this.pos;
    } else if (isNewLine(ch)) {
      out += this.input.slice(chunkStart, this.pos);
      ++this.pos;
      switch (ch) {
        case 13:
          if (this.input.charCodeAt(this.pos) === 10) {
            ++this.pos;
          }
        case 10:
          out += "\n";
          break;
        default:
          out += String.fromCharCode(ch);
          break;
      }
      if (this.options.locations) {
        ++this.curLine;
        this.lineStart = this.pos;
      }
      chunkStart = this.pos;
    } else {
      ++this.pos;
    }
  }
};
pp.readInvalidTemplateToken = function() {
  for (; this.pos < this.input.length; this.pos++) {
    switch (this.input[this.pos]) {
      case "\\":
        ++this.pos;
        break;
      case "$":
        if (this.input[this.pos + 1] !== "{") {
          break;
        }
      // fall through
      case "`":
        return this.finishToken(types$1.invalidTemplate, this.input.slice(this.start, this.pos));
      case "\r":
        if (this.input[this.pos + 1] === "\n") {
          ++this.pos;
        }
      // fall through
      case "\n":
      case "\u2028":
      case "\u2029":
        ++this.curLine;
        this.lineStart = this.pos + 1;
        break;
    }
  }
  this.raise(this.start, "Unterminated template");
};
pp.readEscapedChar = function(inTemplate) {
  var ch = this.input.charCodeAt(++this.pos);
  ++this.pos;
  switch (ch) {
    case 110:
      return "\n";
    // 'n' -> '\n'
    case 114:
      return "\r";
    // 'r' -> '\r'
    case 120:
      return String.fromCharCode(this.readHexChar(2));
    // 'x'
    case 117:
      return codePointToString(this.readCodePoint());
    // 'u'
    case 116:
      return "	";
    // 't' -> '\t'
    case 98:
      return "\b";
    // 'b' -> '\b'
    case 118:
      return "\v";
    // 'v' -> '\u000b'
    case 102:
      return "\f";
    // 'f' -> '\f'
    case 13:
      if (this.input.charCodeAt(this.pos) === 10) {
        ++this.pos;
      }
    // '\r\n'
    case 10:
      if (this.options.locations) {
        this.lineStart = this.pos;
        ++this.curLine;
      }
      return "";
    case 56:
    case 57:
      if (this.strict) {
        this.invalidStringToken(
          this.pos - 1,
          "Invalid escape sequence"
        );
      }
      if (inTemplate) {
        var codePos = this.pos - 1;
        this.invalidStringToken(
          codePos,
          "Invalid escape sequence in template string"
        );
      }
    default:
      if (ch >= 48 && ch <= 55) {
        var octalStr = this.input.substr(this.pos - 1, 3).match(/^[0-7]+/)[0];
        var octal = parseInt(octalStr, 8);
        if (octal > 255) {
          octalStr = octalStr.slice(0, -1);
          octal = parseInt(octalStr, 8);
        }
        this.pos += octalStr.length - 1;
        ch = this.input.charCodeAt(this.pos);
        if ((octalStr !== "0" || ch === 56 || ch === 57) && (this.strict || inTemplate)) {
          this.invalidStringToken(
            this.pos - 1 - octalStr.length,
            inTemplate ? "Octal literal in template string" : "Octal literal in strict mode"
          );
        }
        return String.fromCharCode(octal);
      }
      if (isNewLine(ch)) {
        if (this.options.locations) {
          this.lineStart = this.pos;
          ++this.curLine;
        }
        return "";
      }
      return String.fromCharCode(ch);
  }
};
pp.readHexChar = function(len) {
  var codePos = this.pos;
  var n2 = this.readInt(16, len);
  if (n2 === null) {
    this.invalidStringToken(codePos, "Bad character escape sequence");
  }
  return n2;
};
pp.readWord1 = function() {
  this.containsEsc = false;
  var word = "", first = true, chunkStart = this.pos;
  var astral = this.options.ecmaVersion >= 6;
  while (this.pos < this.input.length) {
    var ch = this.fullCharCodeAtPos();
    if (isIdentifierChar(ch, astral)) {
      this.pos += ch <= 65535 ? 1 : 2;
    } else if (ch === 92) {
      this.containsEsc = true;
      word += this.input.slice(chunkStart, this.pos);
      var escStart = this.pos;
      if (this.input.charCodeAt(++this.pos) !== 117) {
        this.invalidStringToken(this.pos, "Expecting Unicode escape sequence \\uXXXX");
      }
      ++this.pos;
      var esc = this.readCodePoint();
      if (!(first ? isIdentifierStart : isIdentifierChar)(esc, astral)) {
        this.invalidStringToken(escStart, "Invalid Unicode escape");
      }
      word += codePointToString(esc);
      chunkStart = this.pos;
    } else {
      break;
    }
    first = false;
  }
  return word + this.input.slice(chunkStart, this.pos);
};
pp.readWord = function() {
  var word = this.readWord1();
  var type = types$1.name;
  if (this.keywords.test(word)) {
    type = keywords[word];
  }
  return this.finishToken(type, word);
};
var version = "8.15.0";
Parser.acorn = {
  Parser,
  version,
  defaultOptions,
  Position,
  SourceLocation,
  getLineInfo,
  Node,
  TokenType,
  tokTypes: types$1,
  keywordTypes: keywords,
  TokContext,
  tokContexts: types,
  isIdentifierChar,
  isIdentifierStart,
  Token,
  isNewLine,
  lineBreak,
  lineBreakG,
  nonASCIIwhitespace
};
function parse3(input, options3) {
  return Parser.parse(input, options3);
}

// src/scenarios.mjs
var import_node_path3 = require("node:path");

// src/boundaries.mjs
var numbers = [
  0,
  1,
  -1,
  0.5,
  2,
  -1.25,
  1.005,
  2.675,
  0.1,
  1e-8,
  9,
  10,
  59,
  60,
  99,
  100,
  127,
  128,
  255,
  256,
  999,
  1e3,
  1023,
  1024
];
var strings = [
  "",
  " a	 b\nC ",
  "foo-BAZ_42",
  "0",
  "a",
  "\u4E2D\u6587ABC123",
  "\u{1F469}\u200D\u{1F4BB}",
  "e\u0301",
  "XMLHttpRequest2",
  `A&B <x> "double" 'single'`,
  "&amp; &#65;",
  "\u0130stanbul Stra\xDFe",
  "a--b__c",
  " ",
  "\r\n",
  "a.b/c.txt",
  ".hidden",
  "x%20y+z",
  "https://example.org/a?b=1#c",
  "a+b@example.org",
  "127.0.0.1",
  "::1",
  "#abc",
  "1.0.0",
  "2024-02-29",
  "2s",
  "-1",
  "1.25",
  "001",
  "1e3",
  "0xff",
  "true",
  "null",
  '{"a":1}',
  "[1,2]",
  "\x1B[31mred\x1B[0m"
];
function safe(value) {
  if (typeof value === "number") return Number.isFinite(value) && !Object.is(value, -0) && (!Number.isInteger(value) || Number.isSafeInteger(value));
  if (typeof value === "string") return value.isWellFormed();
  if (value === null || typeof value === "boolean") return true;
  return typeof value === "object" && Object.entries(value).every(([k2, v]) => !["__proto__", "prototype", "constructor"].includes(k2) && safe(v));
}
function formatted(s2) {
  const unit = /^(-?\d+(?:\.\d+)?)( *[a-z%]{1,12})$/i.exec(s2);
  if (unit) return [0, +unit[1] - 1, +unit[1] + 1, 1, -1, 0.5, 59, 60, 999, 1e3, 1023, 1024].filter(safe).map((n2) => n2 + unit[2]);
  if (/^P[T\d]/.test(s2)) return ["PT0S", "PT59S", "PT1M", "P1D"];
  if (/^#/.test(s2)) return ["#fff", "#000000", "#ff00aa80", "#abcd"];
  if (/^\d\d:\d\d/.test(s2)) return ["00:00", "23:59", "12:00:00", "24:00"];
  if (/^\d{4}-\d\d-\d\d/.test(s2)) return ["2024-02-29", "2000-01-01", "1970-01-01T00:00:00Z"];
  if (/^\d+\.\d+\.\d+\.\d+$/.test(s2)) return ["0.0.0.0", "255.255.255.255", "256.0.0.1", "::1"];
  if (/^v?\d+\.\d+\.\d+/.test(s2)) return ["0.0.0", "1.0.0-rc.1", "1.0.0+build", "v1.2.3"];
  if (/^https?:\/\//i.test(s2)) return ["https://example.org/", "http://localhost:8080/a%20b?x=1&x=2#c"];
  if (/^[+-]?\d/.test(s2)) return ["0", "-1", "001", "1.5", "+2", "1e3"];
  return [];
}
function variants(value) {
  if (typeof value === "string") return [
    "",
    ...formatted(value),
    " " + value + " ",
    value.toUpperCase(),
    value.toLowerCase(),
    ...strings
  ];
  if (typeof value === "number") {
    const near2 = Math.abs(value) <= 1e6 ? [value - 1, value + 1] : [];
    return [0, ...near2, ...numbers];
  }
  if (typeof value === "boolean") return [!value];
  if (value === null) return [false, 0, "", [], {}];
  if (Array.isArray(value)) return [
    [],
    value.slice(0, 1),
    value.toReversed(),
    value.concat(value.slice(0, 1)),
    [0],
    [1, 1],
    [-1, 0, 1],
    ["a", "b"],
    [null, false, ""],
    [{ a: 1 }, { a: 2 }]
  ];
  const fields = Object.entries(value).slice(0, 6).map(([key4, v]) => {
    if (typeof v === "boolean") return { ...value, [key4]: !v };
    if (typeof v === "number") return { ...value, [key4]: v ? 0 : 1 };
    return { ...value, [key4]: typeof v === "string" ? "" : null };
  });
  return [{}, ...fields, { a: 1 }, { a: { b: [0, false, null] } }, { "a.b": 1, "": 0 }];
}
function* unknown(arity) {
  const tuples2 = [
    [[]],
    [
      "Hello World",
      0,
      "",
      [1, 2, 1],
      { a: 1 },
      -1,
      true,
      null,
      1,
      [],
      {},
      false,
      ...strings.slice(0, 12),
      ...numbers,
      ...strings.slice(12)
    ].map((v) => [v]),
    [
      [1, 2],
      ["a", "b"],
      [[1, 2, 3], 2],
      [{ a: 1 }, { a: 2 }],
      ["ab", 3],
      [0, 0],
      ["", "a"],
      [{ a: 1 }, "a"],
      [[], []],
      [1, -1],
      ["a", "a"],
      [[1], [2]],
      [1, "1"],
      [null, null],
      ["a-b", "-"]
    ],
    [
      [2, 0, 1],
      ["a-b", "-", "_"],
      [[1, 2, 3], 0, 2],
      ["a", 3, "0"],
      [{ a: 1 }, "a", 2],
      [0, 0, 0],
      [-1, 0, 1],
      [1, 2, 3],
      ["abc", 0, 1],
      [[1, 2], 2, 0],
      [{}, { a: 1 }, { b: 2 }]
    ]
  ];
  if (!Number.isInteger(arity) || !tuples2[arity]) return;
  yield* tuples2[arity].slice(0, 9);
  for (const adjacent2 of [arity - 1, arity + 1]) yield* tuples2[adjacent2]?.slice(0, 5) ?? [];
  yield* tuples2[arity].slice(9);
  if (arity !== 1) yield* tuples2[1];
}
function* candidates({ args, aliases = [], arity = args?.length }) {
  if (!args?.length) return yield* unknown(arity);
  const positions = args.map((value, i2) => aliases.some(([to]) => to === i2) ? [] : variants(value));
  const optional = args.length < 3 ? [2, true, {}, false, 0, "-", ""] : [];
  const rounds = Math.max(2, optional.length * 4, ...positions.map((values) => values.length));
  for (let rank = 0; rank < rounds; rank++) {
    for (const [i2, values] of positions.entries())
      if (rank < values.length) yield args.with(i2, values[rank]);
    if (rank === 1 && args.length > 1) yield args.slice(0, -1);
    if (rank === 2 && args.length === 2 && typeof args[0] === typeof args[1]) yield [args[0], args[0]];
    if (rank % 4 === 2 && optional.length) yield [...args, optional.shift()];
  }
}
function boundaries(row) {
  if (row.args && !safe(row.args)) return [];
  const seen = /* @__PURE__ */ new Set([JSON.stringify(row.args)]);
  const result = [];
  for (const args of candidates(row)) {
    if (row.aliases?.some(([to, from]) => from < 0 || from >= to || to >= args.length || args[from] === null || typeof args[from] !== "object")) continue;
    for (const [to, from] of row.aliases ?? []) args[to] = args[from];
    const key4 = JSON.stringify(args);
    if (seen.has(key4)) continue;
    seen.add(key4);
    const copy = JSON.parse(key4);
    for (const [to, from] of row.aliases ?? []) copy[to] = copy[from];
    result.push(copy);
    if (result.length === 56) break;
  }
  return result;
}

// src/requirements.mjs
var import_node_util4 = require("node:util");

// src/learn.mjs
var import_node_crypto4 = require("node:crypto");
var import_node_util3 = require("node:util");
function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const keys = Object.keys(value).filter((key4) => value[key4] !== void 0).sort();
  return "{" + keys.map((key4) => JSON.stringify(key4) + ":" + canonical(value[key4])).join(",") + "}";
}
function fingerprint({ source, ...check }, schema2) {
  if (schema2 === "proofship.suite.v4") return (0, import_node_crypto4.createHash)("sha256").update(canonical({ source, ...check })).digest("hex");
  return (0, import_node_crypto4.createHash)("sha256").update((source?.startsWith("observed:") ? "observed:" : "") + canonical(check)).digest("hex");
}
function snapshot2(check, first, second) {
  if (first?.status !== "PASS" || !["sync", "promise"].includes(first.returns)) return;
  const { value, returns } = first;
  if (check.returns && check.returns !== returns) return;
  if (check.project && typeof value !== "string") return;
  try {
    if (check.project === "isoDate" && new Date(value).toISOString() !== value) return;
    const json = JSON.stringify(value);
    if (!json || Buffer.byteLength(json) > 8192) return;
    const equals = JSON.parse(json, (_2, item) => {
      if (Number.isInteger(item) && !Number.isSafeInteger(item)) throw RangeError();
      return item;
    });
    if ((0, import_node_util3.isDeepStrictEqual)(equals, value) && (0, import_node_util3.isDeepStrictEqual)(first, second))
      return { ...check, source: "observed:" + check.source, equals, returns };
  } catch {
  }
}
function suiteText(suite) {
  return JSON.stringify(suite, null, suite.schema === "proofship.suite.v4" ? 0 : 2) + "\n";
}
var fits = (suite) => Buffer.byteLength(suiteText(suite)) <= 65536;
function extendSuite(suite, checks, first, second) {
  let result = suite;
  for (const [i2, check] of checks.entries()) {
    const row = snapshot2(check, first[i2], second[i2]);
    if (!row) continue;
    const id = fingerprint(row, suite.schema);
    if (result.required.includes(id)) continue;
    const next = { ...result, checks: [...result.checks, row], required: [...result.required, id] };
    if (fits(next)) result = next;
  }
  return { ...result, required: result.required.toSorted() };
}
function learnSuite(suite, first, second, entries = [], schema2 = "proofship.suite.v3") {
  const identify = (row) => fingerprint(row, schema2);
  const checks = JSON.parse(JSON.stringify(suite.checks));
  const exact = checks.filter((row) => Object.hasOwn(row, "equals"));
  const conflicts = checks.filter((row, i2) => Object.hasOwn(row, "equals") && [first[i2], second[i2]].some((result2) => result2?.status !== "PASS" || !(0, import_node_util3.isDeepStrictEqual)(row.equals, result2.value) || row.returns && row.returns !== result2.returns));
  let result = {
    schema: schema2,
    package: suite.package,
    baselineSha256: suite.baselineSha256,
    entries: [...new Set(entries)].sort(),
    conflicts: [...new Set(conflicts.map(identify))].sort(),
    checks,
    required: [...new Set(exact.map(identify))]
  };
  if (!fits(result)) throw Error("The original checks and required fingerprints exceed 64 KiB.");
  for (const [i2, check] of checks.entries()) {
    if (!check.args || Object.hasOwn(check, "equals")) continue;
    const learned = snapshot2(check, first[i2], second[i2]);
    if (!learned) continue;
    const trial = {
      ...result,
      checks: result.checks.with(i2, learned),
      required: [.../* @__PURE__ */ new Set([...result.required, identify(learned)])]
    };
    if (fits(trial)) result = trial;
  }
  result.checks = result.checks.filter((c2) => !c2.source.startsWith("explore:"));
  result.required.sort();
  return result;
}

// src/requirements.mjs
function entryKey(row) {
  const key4 = row.export === void 0 ? "<module>" : row.export.replaceAll("%", "%25").replaceAll("<", "%3C");
  return row.mode + ":" + key4;
}
function corroborated(claim, matching) {
  const direct = (c2) => !c2.receiver && !c2.setup && !c2.aliases && !c2.project && c2.args.length === 1;
  if (!direct(claim) || !/^README:L\d+$/.test(claim.source) || !["number", "string"].includes(typeof claim.args[0]) || !["number", "string", "boolean"].includes(typeof claim.equals)) return false;
  const rows = matching.filter((c2) => direct(c2) && c2.source === "observed:explore:feedback" && c2.returns && (!claim.returns || c2.returns === claim.returns) && typeof c2.args[0] === typeof claim.args[0] && c2.args[0] !== claim.args[0] && typeof c2.equals === typeof claim.equals);
  return new Set(rows.map((c2) => c2.args[0])).size >= 12 && new Set(rows.map((c2) => c2.equals)).size >= 2;
}
function evidenceGaps(checks, entries, schema2) {
  const exact = checks.filter((c2) => c2.args && Object.hasOwn(c2, "equals") && !c2.inverse);
  const gaps = [];
  const adaptive = schema2 === "proofship.suite.v4";
  if (adaptive && entries.length > 80) gaps.push("partial:surface");
  for (const id of /* @__PURE__ */ new Set([...entries, ...checks.filter((c2) => c2.args || c2.callable).map(entryKey)])) {
    const matching = exact.filter((c2) => entryKey(c2) === id);
    const claims = matching.filter((c2) => !c2.source.startsWith("observed:"));
    if (!claims.length) gaps.push("independent:" + id);
    else if (adaptive && claims.every((c2) => /^(usage:runner:|oracle:(?:math|text):)/.test(c2.source)))
      gaps.push("corroboration:" + id);
    else if (claims.some((c2) => c2.args.length) && claims.every((c2) => (0, import_node_util4.isDeepStrictEqual)(c2.args, claims[0].args)) && !(adaptive && claims.some((c2) => corroborated(c2, matching))))
      gaps.push("diversity:" + id);
  }
  return gaps;
}
function autoGaps(checks, required = [], schema2) {
  if (!required.length && schema2 !== "proofship.suite.v4") return [];
  const present = new Set(checks.filter((c2) => Object.hasOwn(c2, "equals")).map((c2) => fingerprint(c2, schema2)));
  const gaps = required.filter((id) => !present.has(id)).map((id) => "auto:" + id);
  if (schema2 === "proofship.suite.v4") {
    for (const id of present) if (!required.includes(id)) gaps.push("unsealed:" + id);
  }
  return gaps;
}
function missingRequirements(name, checks, policy) {
  const missing = /* @__PURE__ */ new Set();
  const rows = checks.map(({ source, ...row }) => row);
  for (const { id, package: target, check } of policy.required) {
    if (target === name && !rows.some((row) => (0, import_node_util4.isDeepStrictEqual)(row, check))) missing.add(id);
  }
  if (policy.perEntry) {
    const exact = rows.filter((row) => Object.hasOwn(row, "equals"));
    for (const { mode, export: key4, args } of rows) {
      if (args && !exact.some((row) => row.mode === mode && row.export === key4))
        missing.add("entry:" + entryKey({ mode, export: key4 }));
    }
  }
  return [...missing].sort();
}

// src/explore.mjs
var effects = /^(?:enable|disable|extend|add|set|register|configure|reset|remove|delete|write|save|clear|read|create|install|start|stop|open|close|listen|connect|run|exec|send|load|watch|emit|on|off|bind|init|destroy|use|mount|unmount)(?:[A-Z_0-9]|$)/;
var eligible = (row) => !row.export || /^[a-z][$\w]*$/.test(row.export) && !effects.test(row.export);
var key = (row) => JSON.stringify([row.mode, row.export, row.receiver, row.args, row.aliases, row.setup, row.inverse]);
function expand(suite, surface) {
  const fixed = suite.checks.filter((c2) => !c2.source.startsWith("boundary:"));
  const prior = new Map(suite.checks.filter((c2) => c2.source.startsWith("boundary:")).map((c2) => [key(c2), c2]));
  const seen = new Set(fixed.map(key));
  const groups = /* @__PURE__ */ new Map();
  function group(row) {
    const id = entryKey(row);
    if (!groups.has(id)) groups.set(id, []);
    return groups.get(id);
  }
  function add(row, args) {
    const { mode, export: name, receiver, aliases } = row;
    const check = { mode, export: name, receiver, aliases, args, source: "explore:edge" };
    const id = key(check);
    if (seen.has(id) || Buffer.byteLength(id) > 1024) return;
    seen.add(id);
    group(row).push(prior.get(id) ?? check);
  }
  const seeds = /* @__PURE__ */ new Map();
  for (const row of fixed) {
    if (!row.args || !eligible(row) || row.setup || row.project || row.inverse || /^(conditional|roundtrip):/.test(row.source)) continue;
    const id = entryKey(row);
    if (!seeds.has(id) || seeds.get(id).args.length > row.args.length) seeds.set(id, row);
  }
  const untyped = surface.filter((row) => row.arity <= 3 && eligible(row)).map((row) => [row, boundaries(row)]);
  for (const [row, calls] of untyped) for (const args of calls.slice(0, 12)) add(row, args);
  for (const row of suite.checks) {
    if (row.source.startsWith("boundary:")) add(row, row.args);
  }
  for (const row of seeds.values()) {
    if (row.args.length <= 4) for (const args of boundaries(row)) add(row, args);
  }
  for (const [row, calls] of untyped) for (const args of calls.slice(12)) add(row, args);
  let remaining = 57e3 - Buffer.byteLength(JSON.stringify(fixed, null, 2));
  const queues = [...groups.values()];
  for (let i2 = 0; fixed.length < 80 && queues.some((q) => q[i2]); i2++) {
    for (const q of queues) {
      if (!q[i2] || fixed.length === 80) continue;
      const size = Buffer.byteLength(JSON.stringify(q[i2], null, 2)) + 40;
      if (size > remaining) continue;
      fixed.push(q[i2]);
      remaining -= size;
    }
  }
  return { ...suite, checks: fixed };
}

// src/trace-usage.mjs
function traceUsage(tree, bindings, literal4) {
  const rows = [], active = /* @__PURE__ */ new Set(), escaped = /* @__PURE__ */ new WeakSet();
  const root2 = /* @__PURE__ */ new Map();
  for (const [name, target] of bindings) if (target.mode) root2.set(name, { target });
  if (!root2.size) return rows;
  let budget = 4096;
  function block(body, scope, depth) {
    if ((budget -= body.length) < 0) return false;
    const statements = body.map((s2) => {
      if (s2.type === "ExportNamedDeclaration") return s2.declaration;
      if (s2.type !== "ExportDefaultDeclaration") return s2;
      return s2.declaration.type === "FunctionDeclaration" ? s2.declaration : { type: "ExpressionStatement", expression: s2.declaration };
    });
    for (const s2 of statements) {
      if (!s2 || ["ImportDeclaration", "EmptyStatement", "ExpressionStatement", "ReturnStatement"].includes(s2.type)) continue;
      if (s2.type === "FunctionDeclaration") {
        if (s2.id) scope.set(s2.id.name, { fn: s2, scope });
      } else if (s2.type === "VariableDeclaration" && s2.kind === "const") {
        for (const d2 of s2.declarations) {
          if (d2.id.type === "Identifier") scope.set(d2.id.name, void 0);
          else {
            if (depth || d2.id.type !== "ObjectPattern") return false;
            for (const p2 of d2.id.properties) {
              if (p2.computed || !root2.has(p2.value?.name)) return false;
              scope.set(p2.value.name, void 0);
            }
          }
        }
      } else return false;
    }
    for (const s2 of statements) {
      if (!s2) continue;
      if (s2.type === "ReturnStatement") return !s2.argument || expression(s2.argument, scope, depth);
      if (s2.type === "ExpressionStatement" && !expression(s2.expression, scope, depth)) return false;
      if (s2.type !== "VariableDeclaration") continue;
      for (const { id, init } of s2.declarations) {
        if (--budget < 0) return false;
        const loader = init.type === "MemberExpression" && !init.computed ? init.object : init;
        if (!depth && loader.type === "CallExpression" && loader.callee.name === "require" && loader.arguments.length === 1 && typeof loader.arguments[0].value === "string") {
          if (id.name) scope.set(id.name, root2.get(id.name));
          else for (const p2 of id.properties) scope.set(p2.value.name, root2.get(p2.value.name));
          continue;
        }
        if (!id.name) return false;
        if (["ArrowFunctionExpression", "FunctionExpression"].includes(init.type)) {
          scope.set(id.name, { fn: init, scope });
        } else if (init.type === "CallExpression") {
          if (!expression(init, scope, depth)) return false;
        } else {
          const value = read(init, scope);
          if (value === void 0) return false;
          scope.set(id.name, { value });
        }
      }
    }
    return true;
  }
  function read(node, scope) {
    if (node.end - node.start > 2048) return;
    const value = node.type === "Identifier" ? scope.get(node.name)?.value : literal4(node);
    if (!escaped.has(value)) return value;
  }
  function expression(node, scope, depth, nesting = 0) {
    if (--budget < 0 || rows.length >= 32 || nesting > 8) return false;
    if (node.type !== "CallExpression") return read(node, scope) !== void 0;
    if (node.optional || node.arguments.length > 8 || node.end - node.start > 2048) return false;
    const callee = node.callee;
    const member = callee.type === "MemberExpression" && !callee.computed && !callee.optional && callee.property.name;
    const owner = scope.get(member ? callee.object.name : callee.name);
    if (node.arguments[0]?.type === "CallExpression" && (owner?.target || owner?.fn || member === "log" && callee.object.name === "console" && !scope.has("console"))) {
      expression(node.arguments[0], scope, depth, nesting + 1);
      return false;
    }
    const args = node.arguments.map((arg) => read(arg, scope));
    if (args.includes(void 0)) return false;
    if (owner?.target) {
      const { mode, key: key4 } = owner.target;
      if (member ? ![void 0, "*"].includes(key4) : key4 === "*") return false;
      const row = { mode, args, line: node.loc.start.line, depth };
      if (member || key4) row.export = member || key4;
      if (member) row.receiver = "module";
      for (const value of args) if (value && typeof value === "object") {
        if (escaped.has(value)) return false;
        escaped.add(value);
      }
      rows.push(row);
      return true;
    }
    const fn = owner?.fn;
    if (member || !fn || fn.async || fn.generator || active.has(fn) || depth >= 8 || fn.params.length !== args.length || fn.params.some((p2) => p2.type !== "Identifier")) return false;
    const locals = new Map(owner.scope);
    if (fn.id) locals.set(fn.id.name, owner);
    if (fn.type !== "ArrowFunctionExpression") locals.set("arguments", void 0);
    fn.params.forEach((p2, i2) => locals.set(p2.name, { value: args[i2] }));
    active.add(fn);
    const ok = fn.body.type === "BlockStatement" ? block(fn.body.body, locals, depth + 1) : expression(fn.body, locals, depth + 1);
    active.delete(fn);
    return ok;
  }
  block(tree.body, new Map(root2), 0);
  return rows;
}

// src/scenarios.mjs
var sample = /(?:^|\/)(?:__tests__|examples?|samples?|tests?|specs?|units?|demos?)(?:\/|[.-])|[.-](?:examples?|tests?|specs?|units?)\.[cm]?js$/i;
var excluded = /(?:^|\/)(?:node_modules|__fixtures__|fixtures?|__snapshots__|snapshots?|skipped|disabled)(?:\/|[.-])|[.-](?:skip|disabled|min)\.[cm]?js$/i;
function root({ manifest, files, external }, path, spec, mode) {
  if (typeof spec !== "string") return false;
  if (spec === manifest.name) return true;
  if (external || !/^\.\.?(\/|$)/.test(spec) || manifest.main != null && typeof manifest.main !== "string") return false;
  const target = import_node_path3.posix.join(import_node_path3.posix.dirname(path), spec).replace(/\/$/, "");
  const main = import_node_path3.posix.normalize(manifest.main || "index.js");
  let entry = manifest.exports ?? main;
  if (entry && typeof entry === "object" && Object.hasOwn(entry, ".")) entry = entry["."];
  while (entry && typeof entry === "object")
    entry = Object.entries(entry).find(([key4]) => [mode, "node", "default"].includes(key4))?.[1];
  if (typeof entry !== "string" || manifest.exports != null && !entry.startsWith("./")) return false;
  const resolve2 = (p2) => files.has(p2) ? p2 : files.has(p2 + ".js") ? p2 + ".js" : void 0;
  const dest = manifest.exports ? import_node_path3.posix.normalize(entry) : resolve2(main);
  if (!dest || !files.has(dest) || dest.startsWith("../")) return false;
  if (target !== "." && spec.endsWith("/")) return false;
  if (mode === "import") return target === dest;
  return resolve2(target === "." ? main : target) === dest;
}
function literal2(node, depth = 0) {
  if (!node || depth > 8) return;
  if (node.type === "TemplateLiteral" && !node.expressions.length) {
    const text = node.quasis[0].value.cooked;
    if (text?.isWellFormed()) return text;
  }
  if (node.type === "ArrayExpression") {
    const items = node.elements.map((n2) => literal2(n2, depth + 1));
    if (!items.includes(void 0)) return items;
  }
  if (node.type === "ObjectExpression") {
    const obj = {};
    for (const p2 of node.properties) {
      if (p2.kind !== "init" || p2.computed || p2.method || p2.shorthand) return;
      const key4 = p2.key.name ?? p2.key.value;
      if (typeof key4 !== "string" || !key4.isWellFormed() || ["constructor", "prototype", "__proto__"].includes(key4) || Object.hasOwn(obj, key4)) return;
      const v2 = literal2(p2.value, depth + 1);
      if (v2 === void 0) return;
      obj[key4] = v2;
    }
    return obj;
  }
  const v = node.type === "Literal" ? node.value : node.operator === "-" && typeof node.argument?.value === "number" ? -node.argument.value : void 0;
  if (v === null || typeof v === "boolean" || typeof v === "string" && v.isWellFormed()) return v;
  if (Number.isFinite(v) && !Object.is(v, -0) && (!Number.isInteger(v) || Number.isSafeInteger(v))) return v;
}
function declarations2(tree) {
  const counts = /* @__PURE__ */ new Map();
  function mark(n2, weight = 1) {
    if (!n2) return;
    while (n2.type === "MemberExpression") {
      n2 = n2.object;
      weight = 2;
    }
    if (weight === 2 && n2.type === "CallExpression") unsafe = true;
    if (n2.type === "Identifier") counts.set(n2.name, (counts.get(n2.name) ?? 0) + weight);
    if (n2.type === "AssignmentPattern") mark(n2.left, weight);
    if (n2.type === "RestElement") mark(n2.argument, weight);
    if (n2.type === "ObjectPattern") for (const p2 of n2.properties) mark(p2.value ?? p2, weight);
    if (n2.type === "ArrayPattern") for (const p2 of n2.elements) mark(p2, weight);
  }
  let unsafe = false;
  const queue = [tree];
  while (queue.length) {
    const n2 = queue.pop();
    if (n2.callee?.name === "eval") return;
    mark(n2.id ?? n2.local ?? n2.param);
    for (const p2 of n2.params ?? []) mark(p2);
    const alias = n2.type === "VariableDeclarator" ? n2.init : n2.type === "AssignmentExpression" ? n2.right : null;
    if (alias?.type === "Identifier") mark(alias, 2);
    if (n2.type === "CallExpression") {
      for (const arg of n2.arguments) if (arg.type === "Identifier") mark(arg, 2);
    }
    if (["AssignmentExpression", "ForInStatement", "ForOfStatement"].includes(n2.type)) mark(n2.left, 2);
    if (n2.type === "UpdateExpression" || n2.operator === "delete") mark(n2.argument, 2);
    for (const v of Object.values(n2)) {
      if (Array.isArray(v)) {
        for (const child of v) if (child?.type) queue.push(child);
      } else if (v?.type) queue.push(v);
    }
  }
  if (!unsafe) return counts;
}
function extract(pkg, path, tree, callable, add) {
  const counts = declarations2(tree);
  if (!counts) return;
  const esm = path.endsWith(".mjs") || tree.body.some((s2) => s2.type.startsWith("Import") || s2.type.startsWith("Export")) || !pkg.external && path.endsWith(".js") && pkg.manifest.type === "module";
  const bindings = /* @__PURE__ */ new Map();
  function bind(local, spec, mode, key4) {
    if (esm && mode === "require" || !esm && mode === "import" || mode === "import" && path.endsWith(".cjs")) return;
    if (!local || counts.get(local) !== 1) return;
    if (/^(?:node:)?assert(?:\/strict)?$/.test(spec))
      bindings.set(local, { assert: true, strict: spec.endsWith("/strict") || key4 === "strict", key: key4 });
    else if ((spec === "tape" || spec === "ava") && (!key4 || key4 === "default"))
      bindings.set(local, { test: "test", framework: spec });
    else if (spec === "node:test") bindings.set(local, { test: key4 ?? "test" });
    else if (root(pkg, path, spec, mode)) bindings.set(local, { mode, key: key4 });
  }
  function inspect2(expr, depth = 0, context) {
    if (expr?.type === "AwaitExpression") expr = expr.argument;
    if (expr?.type !== "CallExpression" || expr.optional || depth > 8) return;
    const { callee, arguments: args } = expr;
    const member = callee.type === "MemberExpression" && !callee.computed && callee.property.name;
    const name = member ? callee.object.name : callee.name;
    const owner = bindings.get(name);
    const runner = owner?.test ?? (!counts.has(name) && name);
    if (!member && ["describe", "it", "test", "suite", "default"].includes(runner) && args.length === 2 && typeof args[0].value === "string" && ["FunctionExpression", "ArrowFunctionExpression"].includes(args[1].type) && !args[1].generator) {
      const body = args[1].body;
      const param = args[1].params[0];
      const callback = owner?.framework && param?.type === "Identifier" && !bindings.has(param.name) && { name: param.name, framework: owner.framework };
      if (body.type !== "BlockStatement") return inspect2(body, depth + 1, callback);
      if (callback && body.body.some((s2) => s2.type !== "ExpressionStatement" || s2.expression.type !== "CallExpression" || s2.expression.callee.object?.name !== callback.name)) return;
      if (body.body.some((s2) => ["skip", "todo"].includes(s2.expression?.callee?.property?.name))) return;
      for (const s2 of body.body) {
        if (callback && s2.expression.callee.property?.name === "end") break;
        if (s2.type === "ExpressionStatement") inspect2(s2.expression, depth + 1, callback);
        else if (s2.type === "VariableDeclaration") declaration2(s2, depth + 1);
        else {
          if (s2.type === "ReturnStatement") inspect2(s2.argument, depth + 1);
          break;
        }
      }
      return;
    }
    const method = member || owner?.key;
    const harness = member && context?.name === name && context?.framework;
    const strict = harness === "tape" && ["equal", "strictEqual"].includes(member) || harness === "ava" && ["is", "deepEqual"].includes(member);
    const assertion = strict || owner?.assert && (["strictEqual", "deepStrictEqual"].includes(method) || owner.strict && ["equal", "deepEqual"].includes(method)) && (!member || [void 0, "default", "*", "strict"].includes(owner.key));
    const sample2 = harness === "tape" && ["deepEqual", "ok", "notOk"].includes(member) || owner?.assert && ["equal", "deepEqual", "ok"].includes(member);
    const wrapped = assertion || sample2 || name === "console" && !counts.has(name) && member === "log";
    const input = wrapped ? args[0] : expr;
    const call = input?.type === "AwaitExpression" ? input.argument : input;
    if (call?.type !== "CallExpression" || call.optional || call.arguments.length > 8 || call.end - call.start > 2048) return;
    const fn = call.callee;
    const prop = fn.type === "MemberExpression" && !fn.computed && fn.property.name;
    const target = bindings.get(prop ? fn.object.name : fn.name);
    if (!target?.mode || (prop ? ![void 0, "*"].includes(target.key) : target.key === "*")) return;
    const key4 = prop || target.key;
    if (!callable.has(JSON.stringify([target.mode, key4]))) return;
    const inputs = call.arguments.map((n2) => literal2(n2));
    if (inputs.includes(void 0)) return;
    const origin = pkg.consumer ? "downstream:" + pkg.consumer + ":" : strict ? "usage:runner:" + harness + ":" : "usage:";
    const row = { mode: target.mode, args: inputs, source: origin + path + ":" + call.loc.start.line };
    if (key4) row.export = key4;
    if (prop) row.receiver = "module";
    if (!pkg.consumer && assertion && (args.length === 2 || args.length === 3 && typeof args[2].value === "string") && args[1].end - args[1].start <= 2048) {
      const expected = literal2(args[1]);
      if (expected !== void 0 && (method.startsWith("deep") || !expected || typeof expected !== "object"))
        row.equals = expected;
    }
    add(row);
  }
  function declaration2(s2, depth) {
    if (s2.type === "VariableDeclaration") for (const { id, init } of s2.declarations) {
      const member = pkg.consumer && init?.type === "MemberExpression" && !init.computed && !init.optional;
      const loader = member ? init.object : init;
      if (!counts.has("require") && loader?.type === "CallExpression" && loader.callee.name === "require" && !loader.optional && loader.arguments.length === 1 && typeof loader.arguments[0].value === "string") {
        const spec = loader.arguments[0].value;
        if (id.type === "Identifier") bind(id.name, spec, "require", member ? init.property.name : void 0);
        if (!member && id.type === "ObjectPattern") {
          for (const p2 of id.properties)
            if ((p2.shorthand || pkg.consumer) && !p2.computed && p2.type === "Property" && p2.key.name && p2.value.name)
              bind(p2.value.name, spec, "require", p2.key.name);
        }
      } else inspect2(init, depth);
    }
  }
  for (const s2 of tree.body) {
    if (s2.type === "ImportDeclaration") for (const field of s2.specifiers) {
      const key4 = field.imported?.name ?? (field.type === "ImportDefaultSpecifier" ? "default" : "*");
      if (pkg.consumer || !field.imported || key4 === field.local.name) bind(field.local.name, s2.source.value, "import", key4);
    }
    declaration2(s2, 0);
    if (s2.type === "ExpressionStatement") inspect2(s2.expression);
    if (s2.type === "ThrowStatement") break;
  }
  for (const { line, depth, ...row } of traceUsage(tree, bindings, literal2)) {
    if (!callable.has(JSON.stringify([row.mode, row.export]))) continue;
    const origin = pkg.consumer ? "downstream:" + pkg.consumer + ":" : "usage:";
    add({ ...row, source: origin + (depth ? "flow" + depth + ":" : "") + path + ":" + line });
  }
  if (!pkg.consumer) return;
  const todo = [tree];
  while (todo.length) {
    const n2 = todo.pop();
    if (n2.type === "CallExpression") {
      if (["skip", "todo"].includes(n2.callee.property?.name)) continue;
      inspect2(n2);
    }
    for (const value of Object.values(n2)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child?.type) todo.push(child);
      } else if (value?.type) todo.push(value);
    }
  }
}
function scenarios(pkg, surface) {
  const claims = /* @__PURE__ */ new Map(), calls = /* @__PURE__ */ new Map(), conflicts = /* @__PURE__ */ new Set();
  const callable = new Set(surface.filter(eligible).map((row) => JSON.stringify([row.mode, row.export])));
  let budget = 1024 * 1024;
  for (const [path, bytes] of pkg.files) {
    if (!/\.[cm]?js$/i.test(path) || !pkg.external && !sample.test(path) || excluded.test(path) || bytes.length > Math.min(budget, 131072)) continue;
    budget -= bytes.length;
    let tree;
    try {
      tree = parse3(
        new TextDecoder("utf8", { fatal: true }).decode(bytes),
        { ecmaVersion: "latest", sourceType: "module", locations: true }
      );
    } catch {
      continue;
    }
    extract(pkg, path, tree, callable, (row) => {
      if (Buffer.byteLength(JSON.stringify(row, null, 2)) > 1024) return;
      const id = JSON.stringify([row.mode, row.export, row.receiver, row.args]);
      if (conflicts.has(id)) return;
      if (claims.has(id)) {
        if (Object.hasOwn(row, "equals") && !(0, import_node_util5.isDeepStrictEqual)(row.equals, claims.get(id).equals)) {
          claims.delete(id);
          conflicts.add(id);
        }
        return;
      }
      if (Object.hasOwn(row, "equals") && claims.size + conflicts.size < 256) {
        calls.delete(id);
        claims.set(id, row);
      } else if (!calls.has(id) && calls.size < 32) calls.set(id, row);
    });
  }
  return [...claims.values(), ...calls.values()].slice(0, 32);
}

// src/consumers.mjs
async function pinned(file) {
  const stat = await (0, import_promises3.lstat)(file);
  if (!stat.isFile() || stat.size > 16384) throw Error("Expected a small consumer manifest.");
  const pins = JSON.parse(await (0, import_promises3.readFile)(file, "utf8"));
  const hashes = /* @__PURE__ */ new Set();
  if (!Array.isArray(pins) || !pins.length || pins.length > 8)
    throw Error("Supply between one and eight pinned consumer archives.");
  for (const pin of pins) {
    if (typeof pin?.file !== "string" || !/^[\w-][\w.-]*\.tgz$/.test(pin.file) || typeof pin.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(pin.sha256) || hashes.has(pin.sha256))
      throw Error("Invalid or duplicate consumer pin.");
    hashes.add(pin.sha256);
  }
  return pins;
}
async function inventory(directory) {
  if (!(await (0, import_promises3.lstat)(directory)).isDirectory()) throw Error("Expected a consumer directory.");
  const names = (await (0, import_promises3.readdir)(directory)).filter((name) => name.endsWith(".tgz")).sort();
  if (names.length > 256) throw Error("Discover accepts at most 256 archives.");
  let size = 0;
  for (const name of names) size += (await (0, import_promises3.lstat)((0, import_node_path4.join)(directory, name))).size;
  if (size > 128 * 1024 * 1024) throw Error("Consumer directory exceeds 128 MiB.");
  return names.map((file) => ({ file }));
}
async function downstream(file, target, surface, directory) {
  const auto = directory !== void 0;
  if (auto && file !== void 0) throw Error("Choose --consumers or --discover.");
  if (!auto && file === void 0) return { calls: [], sources: [] };
  const pins = auto ? await inventory(directory) : await pinned(file);
  const discovery = { scanned: pins.length, invalid: 0, compatible: 0 };
  const matches = [];
  for (const pin of pins) {
    let archive;
    try {
      archive = await inspect((0, import_node_path4.join)(directory ?? (0, import_node_path4.dirname)(file), pin.file), { collect: true });
    } catch (error) {
      if (!auto) throw error;
      discovery.invalid++;
      continue;
    }
    const { npm, sha256 } = archive;
    if (!auto && sha256 !== pin.sha256) throw Error("Consumer archive digest mismatch.");
    const { name, version: version2, dependencies, peerDependencies, optionalDependencies } = npm.manifest;
    const range = optionalDependencies?.[target.name] ?? dependencies?.[target.name] ?? peerDependencies?.[target.name];
    if (name === target.name || typeof range !== "string" || !range.trim() || range.length > 256) {
      if (auto) continue;
      throw Error("Expected a downstream project declaring the target package.");
    }
    const compatible = (0, import_satisfies.default)(target.version, range);
    if (auto && !compatible) continue;
    if (compatible) discovery.compatible++;
    const files = /* @__PURE__ */ new Map();
    if (compatible) for (const [path, bytes] of npm.files) {
      if (/\.[cm]?js$/i.test(path) && bytes.length <= 131072 && bytes.includes(target.name)) files.set(path, bytes);
    }
    const rows = scenarios({ manifest: target, files, external: true, consumer: sha256 }, surface);
    matches.push({ rows, source: { name, version: version2, sha256, range, compatible, files: files.size, candidates: rows.length } });
  }
  if (auto) matches.sort((a, b2) => b2.rows.length - a.rows.length);
  const sources = [], groups = [];
  for (const { rows, source } of matches) {
    if (auto && sources.some((s2) => s2.name === source.name)) continue;
    groups.push(rows);
    sources.push(source);
    if (sources.length === 8) break;
  }
  const calls = [], seen = /* @__PURE__ */ new Set();
  for (let i2 = 0; i2 < 32 && calls.length < 32; i2++) {
    for (const group of groups) {
      const row = group[i2];
      if (!row || calls.length === 32) continue;
      const id = JSON.stringify([row.mode, row.export, row.receiver, row.args]);
      if (seen.has(id)) continue;
      seen.add(id);
      calls.push(row);
    }
  }
  return { calls, sources, ...auto && { discovery } };
}

// src/constraints.mjs
var import_node_util6 = require("node:util");
var kind = (v) => Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
var key2 = (c2) => JSON.stringify([c2.mode, c2.export, c2.args]);
var adjacent = (n2) => [n2, n2 - 1, n2 + 1];
function safe2(v, depth = 0) {
  if (depth > 6) return false;
  if (typeof v === "number") return Math.abs(v) <= 1e6 && !Object.is(v, -0);
  if (typeof v === "string") return v.length <= 256 && v.isWellFormed();
  if (v === null || typeof v === "boolean") return true;
  return typeof v === "object" && Object.keys(v).length <= 48 && Object.entries(v).every(([k2, x2]) => k2.length <= 64 && k2.isWellFormed() && !["__proto__", "constructor", "prototype"].includes(k2) && safe2(x2, depth + 1));
}
function guards(fn) {
  const names = fn.params.map((p2) => (p2.type === "AssignmentPattern" ? p2.left : p2).name);
  const edges = [], tests = fn.body.type === "BlockStatement" ? fn.body.body.slice(0, 48).map((s2) => s2.test ?? s2.argument) : [fn.body];
  for (let n2 = 0; n2 < tests.length && n2 < 96; n2++) {
    const t = tests[n2];
    if (!t) continue;
    if (t.type === "LogicalExpression") tests.push(t.left, t.right);
    if (t.type === "ConditionalExpression") tests.push(t.test);
    if (t.type !== "BinaryExpression" || !["<", ">", "<=", ">=", "===", "!==", "==", "!="].includes(t.operator)) continue;
    for (const [a, b2] of [[t.left, t.right], [t.right, t.left]]) {
      if (a.type !== "Identifier" || !names.includes(a.name)) continue;
      const length = b2.type === "MemberExpression" && !b2.computed && b2.property.name === "length";
      const other = length ? b2.object : b2, j = other.type === "Identifier" ? names.indexOf(other.name) : -1;
      const value = b2.type === "Literal" ? b2.value : b2.operator === "-" && Number.isFinite(b2.argument?.value) ? -b2.argument.value : void 0;
      if (j >= 0 || ["number", "boolean", "string"].includes(typeof value))
        edges.push({ i: names.indexOf(a.name), j, length, value });
    }
  }
  return edges;
}
function evidence({ manifest = {}, files = /* @__PURE__ */ new Map() }, mode) {
  const root2 = manifest.exports?.["."] ?? manifest.exports;
  let path = root2 ?? manifest.main ?? "index.js";
  while (path && typeof path === "object")
    path = Object.entries(path).find(([k2]) => ["node", mode, "default"].includes(k2))?.[1];
  function read(p2) {
    const bytes = typeof p2 === "string" && files.get(p2.replace(/^\.\//, ""));
    return bytes && bytes.length <= 262144 ? bytes.toString("utf8") : "";
  }
  const code = read(path);
  const primary = mode === "import" ? "default" : void 0;
  const edges = /* @__PURE__ */ new Map(), types3 = /* @__PURE__ */ new Map(), local = /* @__PURE__ */ new Map(), blocked = /* @__PURE__ */ new Set();
  let body = [];
  try {
    body = parse3(code, { ecmaVersion: "latest", sourceType: mode === "import" ? "module" : "script" }).body;
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof RangeError)) throw error;
  }
  for (const s2 of body) {
    const d2 = s2.declaration ?? s2;
    if (d2.type === "FunctionDeclaration") local.set(d2.id?.name, d2);
    for (const v of d2.declarations ?? []) if (v.init?.params) local.set(v.id.name, v.init);
  }
  function bind(name, value) {
    const fn = value?.type === "Identifier" ? local.get(value.name) : value;
    if (fn?.params && !eligible({ export: fn.id?.name ?? value.name })) blocked.add(name);
    else if (fn?.params && !fn.generator) edges.set(name, guards(fn));
  }
  for (const s2 of body) {
    if (s2.type === "ExportDefaultDeclaration") bind(primary, s2.declaration);
    if (s2.type === "ExportNamedDeclaration") {
      if (s2.declaration?.id) bind(s2.declaration.id.name, s2.declaration);
      for (const v of s2.declaration?.declarations ?? []) bind(v.id.name, v.init);
      if (!s2.source) for (const p2 of s2.specifiers) bind(p2.exported.name, p2.local);
    }
    const e2 = s2.expression;
    if (e2?.type !== "AssignmentExpression" || e2.operator !== "=") continue;
    const dest = code.slice(e2.left.start, e2.left.end);
    if (dest === "module.exports") {
      bind(primary, e2.right);
      for (const p2 of e2.right.properties ?? []) if (!p2.computed && p2.kind === "init" && p2.key.name && p2.key.name !== primary) bind(p2.key.name, p2.value);
    } else if (/^(?:module\.)?exports\.\w+$/.test(dest)) {
      const prop = dest.split(".").at(-1);
      if (prop !== primary) bind(prop, e2.right);
    }
  }
  const ts = read(root2?.[mode]?.types ?? root2?.types ?? manifest.types ?? manifest.typings ?? "index.d.ts").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, " ");
  for (const m2 of ts.matchAll(/(?:^|[;\n])[ \t]*export\s+(default\s+)?(?:declare\s+)?(?:function\s+(\w*)|const\s+(\w+)\s*:)\s*\(([^()]{1,384})\)/g)) {
    const name = m2[1] ? primary : m2[2] ?? m2[3];
    const fields = m2[4].split(",").map((s2) => /^\s*\w+(\??)\s*:\s*(.+?)\s*$/.exec(s2));
    if (types3.has(name) || m2[1] && !eligible({ export: m2[2] ?? m2[3] })) blocked.add(name);
    types3.set(name, fields);
  }
  return { types: types3, edges, blocked };
}
function literals(type) {
  if (type === "boolean") return [true, false];
  const choices = type?.split(/\s*\|\s*/);
  if (choices?.every((s2) => /^(?:'[^'\\]*'|"[^"\\]*"|-?(?:0|[1-9]\d*)|true|false)$/.test(s2)))
    return choices.map((s2) => /^['"]/.test(s2) ? s2.slice(1, -1) : JSON.parse(s2));
}
function* propose({ seeds, fields, edges, staticOnly }) {
  for (const args of seeds) {
    if (fields && (args.length > fields.length || fields.slice(args.length).some((f2) => !f2?.[1]))) continue;
    if (staticOnly) yield ["types", args];
    const domains = (fields ?? args).map((_2, i2) => {
      const type = fields?.[i2]?.[2]?.replace(/^readonly\s+/, "").replace(/^Array<(string|number|boolean)>$/, "$1[]");
      const v = args[i2];
      if (/^(?:number|string|boolean)\[\]$/.test(type) && (!Array.isArray(v) || !v.every((item) => typeof item === type.slice(0, -2)))) return [];
      const set = literals(type);
      if (set) return set;
      if (["number", "string"].includes(type) && kind(v) !== type) return [];
      if (type?.endsWith("[]") && !Array.isArray(v)) return [];
    });
    const allowed = (i2, v) => kind(v) === kind(args[i2]) && (!domains[i2] || domains[i2].includes(v));
    if (!args.every((v, i2) => allowed(i2, v))) continue;
    if (args.length < 4 && fields?.[args.length]?.[1])
      for (const value of domains[args.length] ?? []) yield ["optional", [...args, value]];
    const offers = args.map(() => []);
    for (const { i: i2, j, length, value } of edges) {
      const target = j < 0 ? value : length ? args[j]?.length : args[j];
      if (i2 < args.length && allowed(i2, target)) offers[i2].push(...typeof target === "number" ? adjacent(target) : [target]);
    }
    for (const [i2, pool] of offers.entries()) {
      for (const v of pool) if (allowed(i2, v)) yield ["guard", args.with(i2, v)];
      pool.push(...domains[i2] ?? [], ...seeds.map((a) => a[i2]));
      const base = args[i2];
      for (const [j, other] of args.entries()) if (i2 !== j) {
        if (Array.isArray(other) && ["number", "string", "boolean"].includes(kind(base))) pool.push(...other.slice(0, 4));
        if (typeof base === "number" && typeof other === "number") pool.push(...adjacent(other));
        if (typeof base === "number" && ["array", "string"].includes(kind(other))) pool.push(...adjacent(other.length));
        if (typeof base === "string" && typeof other === "string") pool.push(other, other + base);
        if (typeof base === "string" && kind(other) === "object") pool.push(...Object.keys(other));
      }
      if (typeof base === "boolean") pool.push(!base);
      if (typeof base === "number") pool.push(base + 1, base - 1);
      offers[i2] = [...new Set(pool)].filter((v) => allowed(i2, v) && !(0, import_node_util6.isDeepStrictEqual)(v, base)).slice(0, 8);
    }
    for (let k2 = 0; k2 < 8; k2++) {
      const joint = args.map((v, i2) => offers[i2][k2 % offers[i2].length] ?? v);
      if (args.length > 1) yield ["joint", joint];
      for (const [i2, pool] of offers.entries()) if (k2 < pool.length) yield ["domain", args.with(i2, pool[k2])];
    }
  }
}
function constrained(npm, suite, surface, first, second) {
  const seen = new Set(suite.checks.map(key2)), models = /* @__PURE__ */ new Map(), sources = /* @__PURE__ */ new Map(), documented = /* @__PURE__ */ new Set();
  for (const row of surface) {
    if (!["require", "import"].includes(row.mode) || !eligible(row) || row.export?.length > 100 || row.mode === "import" && !row.export) continue;
    const id = entryKey(row);
    if (!sources.has(row.mode)) sources.set(row.mode, evidence(npm, row.mode));
    const { edges, types: types3, blocked } = sources.get(row.mode);
    if (blocked.has(row.export)) continue;
    const fields = types3.get(row.export);
    if (fields?.length && fields.length <= 4 && fields.every((f2) => f2 && !f2[1]) && !suite.checks.some((c2) => c2.args && entryKey(c2) === id)) {
      const seed = fields.map((f2) => literals(f2[2])?.[0]);
      if (safe2(seed)) models.set(id, { row, seeds: [seed], edges: [], fields, staticOnly: true, explicit: true });
    }
    for (const [i2, c2] of suite.checks.entries()) {
      const a = first[i2];
      if (entryKey(c2) !== id || !c2.args?.length || c2.args.length > 4 || c2.setup || c2.receiver || c2.aliases || c2.project || c2.inverse || /^(conditional|roundtrip):/.test(c2.source) || a?.status !== "PASS" || !["sync", "promise"].includes(a.returns) || c2.returns && c2.returns !== a.returns || !(0, import_node_util6.isDeepStrictEqual)(a, second[i2]) || !safe2(c2.args) || Object.hasOwn(c2, "equals") && !(0, import_node_util6.isDeepStrictEqual)(a.value, c2.equals)) continue;
      const explicit = /^(README:|types:|(?:explore:)?(?:usage|downstream):)/.test(c2.source);
      if (!explicit && (row.arity !== c2.args.length || a.value == null)) continue;
      const group = id + ":" + c2.args.map(kind).join(",");
      if (!models.has(group)) models.set(group, { row, seeds: [], edges: edges.get(row.export) ?? [], fields: types3.get(row.export) });
      const model = models.get(group);
      if (explicit) documented.add(id);
      if (explicit && !model.explicit) model.seeds.length = 0;
      if ((explicit || !model.explicit) && model.seeds.length < 6) model.seeds.push(c2.args);
      model.explicit ||= explicit;
    }
  }
  const queues = [...models.values()].filter((m2) => m2.explicit || !documented.has(entryKey(m2.row)) && (m2.edges.length || m2.fields || m2.seeds.length > 1)).sort((a, b2) => Number(b2.explicit) - Number(a.explicit) || b2.seeds[0].length - a.seeds[0].length).map((m2) => ({ row: m2.row, stream: propose(m2) }));
  const result = [];
  while (queues.length && result.length < 36) {
    const item = queues.shift(), { row, stream } = item;
    for (let step = stream.next(); !step.done; step = stream.next()) {
      const [reason, args] = step.value;
      if (!safe2(args)) continue;
      const call = { mode: row.mode, args, source: "explore:constraint:" + reason };
      if (row.export !== void 0) call.export = row.export;
      const id = key2(call);
      if (seen.has(id) || Buffer.byteLength(id) > 768) continue;
      seen.add(id);
      result.push(JSON.parse(JSON.stringify(call)));
      queues.push(item);
      break;
    }
  }
  return result;
}

// src/guidance.mjs
var import_node_util8 = require("node:util");

// src/instrument.mjs
var import_node_buffer = require("node:buffer");
var skip = /(?:^|\/)(?:__tests__|__fixtures__|tests?|specs?|examples?|fixtures?|bench(?:marks?)?|docs?)(?:\/|\.)|\.(?:test|spec|example|bench)\.[cm]?js$/i;
var reversed = { "<": ">", "<=": ">=", ">": "<", ">=": "<=", "==": "==", "===": "===", "!=": "!=", "!==": "!==" };
function literal3(node) {
  if (node.type === "Literal") {
    const value = node.value;
    if (typeof value === "string" || typeof value === "boolean" || Number.isFinite(value)) return value;
  }
  if (node.type === "UnaryExpression" && ["+", "-"].includes(node.operator) && node.argument.type === "Literal" && Number.isFinite(node.argument.value))
    return node.operator === "-" ? -node.argument.value : node.argument.value;
}
function site(file, test) {
  const info = { file, line: test.loc.start.line };
  if (test.type !== "BinaryExpression" || !Object.hasOwn(reversed, test.operator)) return info;
  const right = literal3(test.right);
  const value = right ?? literal3(test.left);
  if (value === void 0) return info;
  const subject = right === void 0 ? test.right : test.left;
  const member = subject.type === "ChainExpression" ? subject.expression : subject;
  const length = member.type === "MemberExpression" && (member.computed ? literal3(member.property) : member.property.name) === "length";
  const op = right === void 0 ? reversed[test.operator] : test.operator;
  return { ...info, op, value, ...length && { length } };
}
function rewrite(source, options3, file, base) {
  const tests = [];
  function visit(node) {
    if (!node?.type) return true;
    if (node.type === "WithStatement" || node.type === "Identifier" && node.name === "globalThis" || node.type === "CallExpression" && node.callee.name === "eval") return false;
    if (base + tests.length < 512) {
      if (node.type === "IfStatement" || node.type === "ConditionalExpression") tests.push(node.test);
      if (node.type === "LogicalExpression" && node.operator !== "??") tests.push(node.left);
    }
    return Object.values(node).every((child) => Array.isArray(child) ? child.every(visit) : visit(child));
  }
  if (!visit(parse3(source, options3)) || !tests.length) return;
  tests.sort((a, b2) => a.start - b2.start || b2.end - a.end);
  const edits = tests.flatMap(({ start, end }, i2) => [
    [start, " globalThis.__proofshipTrace13(" + (base + i2) + ", ("],
    [end, "))"]
  ]);
  let output = "", offset2 = 0;
  for (const [at3, text] of edits.sort(([a], [b2]) => a - b2)) {
    output += source.slice(offset2, at3) + text;
    offset2 = at3;
  }
  output += source.slice(offset2);
  parse3(output, options3);
  return { bytes: Buffer.from(output), sites: tests.map((test) => site(file, test)) };
}
function instrument({ manifest, files }) {
  const copy = new Map(files);
  const sites = [];
  let remaining = 2 * 1024 ** 2;
  for (const file of [...files.keys()].sort()) {
    if (sites.length === 512 || !remaining) break;
    if (!/\.[cm]?js$/.test(file) || skip.test(file)) continue;
    const bytes = files.get(file);
    if (bytes.length > 512 * 1024 || bytes.length > remaining) continue;
    remaining -= bytes.length;
    if (!(0, import_node_buffer.isUtf8)(bytes)) continue;
    const type = file.endsWith(".mjs") ? "module" : file.endsWith(".cjs") ? "commonjs" : manifest.type;
    const modes2 = type === "module" ? ["module"] : type === "commonjs" ? ["script"] : ["script", "module"];
    const source = bytes.toString();
    for (const sourceType of modes2) {
      const options3 = { ecmaVersion: "latest", locations: true, sourceType, allowReturnOutsideFunction: sourceType === "script" };
      try {
        const result = rewrite(source, options3, file, sites.length);
        if (result) {
          copy.set(file, result.bytes);
          sites.push(...result.sites);
        }
        break;
      } catch (error) {
        if (error instanceof RangeError) break;
        if (!(error instanceof SyntaxError)) throw error;
      }
    }
  }
  return { files: copy, sites };
}

// src/probe.mjs
var import_node_child_process = require("node:child_process");
var import_node_crypto5 = require("node:crypto");
var worker = String.raw`
import { readFileSync, writeSync } from 'node:fs';
import { createRequire, isBuiltin, registerHooks } from 'node:module';
import { isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual, types } from 'node:util';

for (const key of Object.keys(process.env)) delete process.env[key];
const { id, specifier, check, checks, sites } = JSON.parse(readFileSync(0, 'utf8'));
const edges = new Set();
if (sites) Object.defineProperty(globalThis, '__proofshipTrace13', {
  value(index, value) {
    if (Number.isInteger(index) && index >= 0 && index < sites) edges.add(2 * index + Number(!!value));
    return value;
  },
});
const root = process.cwd();
registerHooks({
  resolve(request, context, next) {
    const result = next(request, context);
    if (result.url.startsWith('node:')) return result;
    const path = relative(root, fileURLToPath(result.url));
    if (isAbsolute(path) || path === '..' || path.startsWith('..' + sep))
      throw Error('Module resolved outside the temporary consumer.');
    return result;
  },
});

function preview(value) {
  try {
    const json = JSON.stringify(value);
    if (json?.length > 1024) return '<large ' + typeof value + '>';
    if (json) {
      const snapshot = JSON.parse(json);
      if (isDeepStrictEqual(snapshot, value)) return snapshot;
    }
  } catch {}
  return '<non-JSON ' + typeof value + '>';
}

function observe(value) {
  try {
    let budget = 8192;
    function validate(item) {
      budget -= 1 + (typeof item === 'string' ? item.length : 0);
      if (budget < 0) throw RangeError();
      if (item && typeof item === 'object') {
        const array = Array.isArray(item);
        if (array && item.length > budget) throw RangeError();
        for (const name of Reflect.ownKeys(item)) {
          if (array && name === 'length') continue;
          const field = Object.getOwnPropertyDescriptor(item, name);
          if (typeof name !== 'string' || !field.enumerable || !Object.hasOwn(field, 'value'))
            throw TypeError();
          if (!array) budget -= name.length;
          validate(field.value);
        }
      }
    }
    validate(value);
    const json = JSON.stringify(value);
    if (json && Buffer.byteLength(json) <= 8192) {
      const snapshot = JSON.parse(json);
      if (isDeepStrictEqual(snapshot, value)) return { status: 'PASS', value: snapshot };
    }
  } catch {}
  return { status: 'FAIL', code: 'UNSUPPORTED_RESULT', message: 'Expected lossless JSON up to 8 KiB.' };
}

async function probe(check) {
  const pass = { status: 'PASS' };
  let code = 'LOAD_ERROR';
  try {
    if (isBuiltin(specifier)) throw Error('Package name resolves to a Node built-in.');
    const loaded = check.mode === 'import'
      ? await import(specifier) : createRequire(import.meta.url)(specifier);
    if (check.surface) {
      const value = [];
      if (typeof loaded === 'function') value.push({ arity: loaded.length });
      for (const key of Object.keys(loaded ?? {}).sort()) {
        const fn = Object.getOwnPropertyDescriptor(loaded, key)?.value;
        if (typeof fn !== 'function') continue;
        if (!key.trim() || key.length > 100)
          return { status: 'FAIL', code: 'SURFACE_LIMIT' };
        value.push({ export: key, arity: fn.length });
        // Retain an overflow entry so partial discovery always blocks publication.
        if (value.length === 81) break;
      }
      return { ...pass, value };
    }
    if (check.setup) {
      code = 'SETUP_ERROR';
      const { property, from } = check.setup;
      const settings = await import(specifier + from.slice(1));
      const field = Object.getOwnPropertyDescriptor(loaded.default, property);
      if (!field?.writable || !Object.hasOwn(settings, 'default')) throw Error('Expected a writable own setting and a default import.');
      loaded.default[property] = settings.default;
      code = 'LOAD_ERROR';
    }
    let owner = loaded;
    if (check.receiver === 'default')
      owner = loaded != null && Object.hasOwn(loaded, 'default') ? loaded.default : undefined;
    const keys = checks && check.inverse !== undefined ? [check.export, check.inverse] : [check.export];
    let args = check.args;
    for (const [to, from] of check.aliases ?? []) args[to] = args[from];
    let actual;
    for (const [i, key] of keys.entries()) {
      if (key !== undefined && (owner == null || !Object.hasOwn(owner, key)))
        return { status: 'FAIL', code: 'MISSING_EXPORT', message: 'Missing own export.' };
      if (!args && !check.callable) return pass;
      code = 'CALL_ERROR';
      const fn = key === undefined ? owner : owner[key];
      if (typeof fn !== 'function')
        return { status: 'FAIL', code: 'NOT_CALLABLE', message: 'Expected a function.' };
      if (!args) return pass;
      const result = Reflect.apply(fn, check.receiver ? owner : undefined, args);
      const native = types.isPromise(result);
      const then = !native && result?.then;
      const asyncResult = native || typeof then === 'function';
      pass[i ? 'inverseReturns' : 'returns'] = asyncResult ? 'promise' : 'sync';
      // Only a synchronous contract observes the value before queued microtasks.
      if (native) actual = await result;
      else if (asyncResult) actual = await { then: (...callbacks) => Reflect.apply(then, result, callbacks) };
      else {
        if (check.returns !== 'sync') await null;
        actual = result;
      }
      args = [actual];
    }
    if (!checks && check.returns && check.returns !== pass.returns) return {
      status: 'FAIL', code: 'WRONG_RETURN_KIND', message: 'Return kind differs from the contract.',
      returns: pass.returns, expected: check.returns,
    };
    if (check.project === 'isoDate') {
      if (!types.isDate(actual) || !Number.isFinite(actual.getTime()))
        return { status: 'FAIL', code: 'WRONG_RESULT_SHAPE', message: 'Expected a valid Date.' };
      actual = actual.toISOString();
    }
    if (check.project === 'version') {
      const version = actual !== null && typeof actual === 'object' && Object.hasOwn(actual, 'version') && actual.version;
      if (typeof version !== 'string')
        return { status: 'FAIL', code: 'WRONG_RESULT_SHAPE', message: 'Expected an object with an own version string.' };
      actual = version;
    }
    if (checks) return { ...pass, ...observe(actual) };
    if (isDeepStrictEqual(actual, check.equals)) return pass;
    return {
      status: 'FAIL', code: 'WRONG_RESULT', message: 'Result differs from the contract.',
      actual: preview(actual), expected: preview(check.equals),
    };
  } catch (error) {
    let message;
    try {
      message = [error?.code, error?.message ?? error].join(' ')
        .replaceAll(pathToFileURL(root).href, '<consumer>').replaceAll(root, '<consumer>')
        .replace(/[\x00-\x1f\x7f]+/g, ' ').trim().slice(0, 320);
    } catch {}
    return { status: 'FAIL', code, message: message || 'Package threw an exception.' };
  }
}

let result;
if (checks) {
  result = [];
  for (const row of checks) {
    if (sites) edges.clear();
    const observation = await probe(row);
    result.push(sites ? { ...observation, edges: [...edges] } : observation);
  }
} else result = await probe(check);
writeSync(3, JSON.stringify({ id, result }));
`;
function validObservations(result, checks) {
  const kind3 = (value) => value === "sync" || value === "promise";
  return Array.isArray(result) && result.length === checks.length && result.every((row, i2) => {
    if (row?.status === "FAIL") return typeof row.code === "string";
    return row?.status === "PASS" && Object.hasOwn(row, "value") === !!checks[i2].args && (!checks[i2].args || kind3(row.returns)) && (!checks[i2].inverse || kind3(row.inverseReturns));
  });
}
function execute(root2, specifier, request) {
  const id = (0, import_node_crypto5.randomUUID)();
  const child = (0, import_node_child_process.spawnSync)(process.execPath, [
    "--max-old-space-size=96",
    "--permission",
    "--allow-fs-read=" + root2,
    "--no-global-search-paths",
    "--input-type=module",
    "--eval",
    worker
  ], {
    cwd: root2,
    env: { PATH: "", NODE_V8_COVERAGE: "" },
    windowsHide: true,
    input: JSON.stringify({ id, specifier, ...request }),
    encoding: "utf8",
    stdio: ["pipe", "ignore", "ignore", "pipe"],
    maxBuffer: (request.checks ? 768 : 64) * 1024,
    timeout: 1e4,
    killSignal: "SIGKILL"
  });
  if (child.error?.code === "ETIMEDOUT")
    return { status: "FAIL", code: "TIMEOUT", message: "Consumer did not finish within 10 seconds." };
  if (child.error)
    return { status: "FAIL", code: "PROBE_ERROR", message: "Consumer process error: " + child.error.code };
  if (child.status === 0) {
    try {
      const { id: received, result } = JSON.parse(child.output[3]);
      if (received === id && (request.checks ? validObservations(result, request.checks) : ["PASS", "FAIL"].includes(result?.status))) return result;
    } catch {
    }
  }
  return { status: "FAIL", code: "EARLY_EXIT", message: "Consumer exited without a valid result." };
}
async function runProbe(root2, name, check) {
  return execute(root2, name + (check.subpath ?? ".").slice(1), { check });
}
function traceBatch(root2, name, checks, sites) {
  const rows = execute(root2, name, { checks, sites });
  if (!Array.isArray(rows) || !rows.every((row) => Array.isArray(row.edges) && row.edges.length <= 2 * sites && row.edges.every((n2) => Number.isInteger(n2) && n2 >= 0 && n2 < 2 * sites))) return [];
  return rows;
}
function discover(root2, name, modes2) {
  return modes2.flatMap((mode) => {
    const { value, status } = execute(root2, name, { check: { mode, surface: true } });
    if (status !== "PASS" || !Array.isArray(value) || value.length > 81 || !value.every((v) => Number.isSafeInteger(v?.arity) && v.arity >= 0 && (v.export === void 0 ? mode === "require" : typeof v.export === "string" && v.export.trim())))
      throw Error("Cannot establish the callable surface of the baseline.");
    return value.map((v) => ({ mode, export: v.export, arity: v.arity }));
  });
}
function batch(root2, name, checks) {
  try {
    const result = execute(root2, name, { checks });
    return Array.isArray(result) ? result : checks.map(() => ({ ...result }));
  } catch {
    return checks.map(() => ({ status: "FAIL", code: "PROBE_ERROR" }));
  }
}
async function runObservations(root2, name, checks) {
  if (!checks.some((row) => row.setup)) return batch(root2, name, checks);
  const plain2 = checks.filter((row) => !row.setup);
  const results = plain2.length ? batch(root2, name, plain2) : [];
  let i2 = 0;
  return checks.map((row) => row.setup ? batch(root2, name, [row])[0] : results[i2++]);
}

// src/runtime.mjs
var import_node_crypto6 = require("node:crypto");
var import_promises4 = require("node:fs/promises");
var import_node_module = require("node:module");
var import_node_os = require("node:os");
var import_node_path5 = require("node:path");
var import_node_util7 = require("node:util");
var object = (value) => value && typeof value === "object" && !Array.isArray(value);
var only = (value, fields) => object(value) && Object.keys(value).every((k2) => fields.includes(k2));
var segment = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
async function readChecks(file) {
  const stat = await (0, import_promises4.lstat)(file);
  if (!stat.isFile() || stat.size > 65536) throw Error("Expected a regular contract file up to 64 KiB.");
  const bytes = await (0, import_promises4.readFile)(file);
  const contract = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes), (_2, value) => {
    if (typeof value === "number" && (!Number.isFinite(value) || Object.is(value, -0)))
      throw Error("Use finite JSON numbers that round-trip without a sign change.");
    if (Number.isInteger(value) && !Number.isSafeInteger(value))
      throw Error("Unsafe integer in contract or suite. Use a string for integers outside \xB19007199254740991.");
    return value;
  });
  return { contract, hash: (0, import_node_crypto6.createHash)("sha256").update(bytes).digest("hex") };
}
function validateChecks(checks, suite = false, adaptive = false) {
  const limit = suite ? adaptive ? 320 : 80 : 12;
  if (!Array.isArray(checks) || checks.length < 1 || checks.length > limit)
    throw Error("Supply 1 to " + limit + " checks.");
  const fields = [
    "mode",
    "export",
    "args",
    "aliases",
    "equals",
    "receiver",
    "returns",
    "project",
    "callable",
    "setup",
    ...suite ? ["source", "inverse"] : ["subpath"]
  ];
  for (const [index, check] of checks.entries()) {
    const invalid = () => Error("Invalid check " + (index + 1) + ".");
    if (!only(check, fields)) throw invalid();
    const { mode, subpath = ".", export: key4, args, inverse, source, receiver, returns, project } = check;
    if (mode !== "import" && mode !== "require") throw invalid();
    if (subpath !== "." && (typeof subpath !== "string" || !subpath.startsWith("./") || !subpath.slice(2).split("/").every((s2) => segment.test(s2)))) throw invalid();
    if (key4 !== void 0 && (typeof key4 !== "string" || !key4.trim())) throw invalid();
    if (check.callable !== void 0 && (check.callable !== true || args || mode === "import" && key4 === void 0)) throw invalid();
    if (args !== void 0 && (!Array.isArray(args) || mode === "import" && key4 === void 0)) throw invalid();
    if (check.aliases !== void 0) {
      if (!args || !Array.isArray(check.aliases) || !check.aliases.length) throw invalid();
      const destinations = /* @__PURE__ */ new Set();
      let previous = -1;
      for (const pair of check.aliases) {
        if (!Array.isArray(pair) || pair.length !== 2) throw invalid();
        const [to, from] = pair;
        if (!Number.isInteger(to) || !Number.isInteger(from) || from < 0 || from >= to || to >= args.length || to <= previous || destinations.has(from) || !args[from] || typeof args[from] !== "object" || !(0, import_node_util7.isDeepStrictEqual)(args[to], args[from])) throw invalid();
        destinations.add(to);
        previous = to;
      }
    }
    if (receiver !== void 0 && (!args || key4 === void 0 || !["module", "default"].includes(receiver))) throw invalid();
    if (check.setup !== void 0) {
      const setup = check.setup;
      if (!only(setup, ["property", "from", "export"]) || !args || mode !== "import" || !(receiver === "default" || key4 === "default" && !receiver) || subpath !== "." || inverse !== void 0 || setup.export !== "default" || typeof setup.from !== "string" || !setup.from.startsWith("./") || !setup.from.slice(2).split("/").every((s2) => segment.test(s2)) || typeof setup.property !== "string" || !/^[$A-Za-z_][$\w]*$/.test(setup.property) || ["__proto__", "prototype", "constructor"].includes(setup.property)) throw invalid();
    }
    if (returns !== void 0 && (!args || !["sync", "promise"].includes(returns))) throw invalid();
    if (project !== void 0 && (!args || !["version", "isoDate"].includes(project) || inverse !== void 0 || Object.hasOwn(check, "equals") && typeof check.equals !== "string")) throw invalid();
    if (args === void 0 && Object.hasOwn(check, "equals")) throw invalid();
    if (!suite && args !== void 0 && !Object.hasOwn(check, "equals")) throw invalid();
    if (suite && (typeof source !== "string" || !source.trim())) throw invalid();
    if (inverse !== void 0 && (typeof inverse !== "string" || !inverse.trim() || args?.length !== 1 || typeof args[0] !== "string" || check.equals !== args[0])) throw invalid();
  }
}
async function readContract(file, name) {
  const { contract, hash } = await readChecks(file);
  if (!only(contract, ["package", "checks"]) || contract.package !== name)
    throw Error("Contract must name the exact package and its checks.");
  const { checks } = contract;
  validateChecks(checks);
  return { checks, hash };
}
function unsupportedReason({ manifest, files }) {
  const { name } = manifest;
  const parts = name.split("/");
  if (name.length > 214 || (0, import_node_module.isBuiltin)(name) || !(parts.length === 1 ? segment.test(name) : parts.length === 2 && name.startsWith("@") && segment.test(parts[0].slice(1)) && segment.test(parts[1])))
    throw Error("Expected a portable npm package name.");
  namespace()(name, 0, true);
  if (Number(process.versions.node.split(".")[0]) < 24) return "Runtime checks require Node 24+.";
  if (["dependencies", "optionalDependencies", "peerDependencies"].some(
    (key4) => key4 in manifest && (!object(manifest[key4]) || Object.keys(manifest[key4]).length)
  ) || [...files.keys(), name].some((p2) => p2.split("/").some((s2) => /^node_modules$/i.test(s2))))
    return "Use a self-contained package. Runtime checks do not install or borrow dependencies.";
}
async function withConsumer({ manifest: { name }, files }, run) {
  const root2 = await (0, import_promises4.mkdtemp)((0, import_node_path5.join)((0, import_node_os.tmpdir)(), "proofship-runtime-"));
  try {
    const dir = (0, import_node_path5.join)(root2, "node_modules", name);
    for (const [path, bytes] of files) {
      const destination = (0, import_node_path5.join)(dir, path);
      await (0, import_promises4.mkdir)((0, import_node_path5.dirname)(destination), { recursive: true });
      await (0, import_promises4.writeFile)(destination, bytes, { flag: "wx" });
    }
    return await run(root2, name);
  } finally {
    await (0, import_promises4.rm)(root2, { recursive: true, force: true, maxRetries: 3 });
  }
}
async function runContract(file, npm) {
  const { checks, hash } = await readContract(file, npm.manifest.name);
  const runtime = { node: process.version, contractSha256: hash, checks: [] };
  const message = unsupportedReason(npm);
  if (message) return { verdict: "UNVERIFIED", message, runtime };
  return withConsumer(npm, async (root2, name) => {
    for (const check of checks) {
      const result = await runProbe(root2, name, check);
      const { mode, subpath, export: key4 } = check;
      runtime.checks.push({ mode, subpath, export: key4, ...result });
      if (result.status !== "PASS") return { verdict: "FAILED", runtime };
    }
    return { verdict: "PASSED", runtime };
  });
}

// src/guidance.mjs
function neighbors(site2, arg) {
  const n2 = site2.value;
  if (typeof n2 === "number") {
    if (Math.abs(n2) > 1e4 || Object.is(n2, -0)) return [];
    const values = [n2, n2 - 1, n2 + 1];
    if (!site2.length) return values;
    return values.filter((x2) => Number.isInteger(x2) && x2 >= 0 && x2 <= 96).map((x2) => Array.isArray(arg) ? Array(x2).fill(0) : "a".repeat(x2));
  }
  if (typeof n2 === "string") {
    if (n2.length > 100 || !n2.isWellFormed() || /[\x00-\x08]/.test(n2)) return [];
    return [n2, n2.toUpperCase(), n2.toLowerCase(), n2 + " "];
  }
  if (typeof n2 === "boolean") return [n2, !n2];
  return [null, 0, "", false, [], {}, true];
}
var key3 = (c2) => JSON.stringify([c2.mode, c2.export, c2.args]);
var plain = (c2) => c2.args?.length && c2.args.length <= 3 && eligible(c2) && !c2.setup && !c2.receiver && !c2.project && !c2.inverse && !c2.aliases && !/^(conditional|roundtrip):/.test(c2.source) && Buffer.byteLength(key3(c2)) <= 768;
async function guided(npm, checks, first, second) {
  const { files, sites } = instrument(npm);
  const report = { sites: sites.length, initialEdges: 0, attempts: 0, newEdges: 0, discoveries: [] };
  const chosen = [];
  const seeds = checks.flatMap((c2, i2) => plain(c2) && first[i2]?.status === "PASS" && (0, import_node_util8.isDeepStrictEqual)(first[i2], second[i2]) ? [{ check: c2, result: first[i2] }] : []);
  if (!seeds.length || !sites.length) return { checks: chosen, report };
  await withConsumer({ ...npm, files }, (root2, name) => {
    const trace = (rows) => traceBatch(root2, name, rows, sites.length);
    const originals = trace(seeds.map((s2) => s2.check));
    const covered = /* @__PURE__ */ new Set(), frontier = /* @__PURE__ */ new Map();
    for (const [i2, { edges, ...result }] of originals.entries()) {
      if (!(0, import_node_util8.isDeepStrictEqual)(result, seeds[i2].result)) continue;
      for (const edge of edges) {
        covered.add(edge);
        const seed = seeds[i2].check;
        const id = JSON.stringify([seed.mode, seed.export, edge]);
        if (!frontier.has(id)) frontier.set(id, { seed, edge });
      }
    }
    report.initialEdges = covered.size;
    const seen = new Set(checks.map(key3)), pending = [];
    for (const { seed, edge } of frontier.values()) {
      if (covered.has(edge ^ 1)) continue;
      const site2 = sites[edge >> 1];
      for (const [i2, arg] of seed.args.entries()) {
        for (const value of neighbors(site2, arg)) {
          const call = {
            mode: seed.mode,
            export: seed.export,
            args: seed.args.with(i2, value),
            source: "explore:path:" + (edge >> 1),
            returns: "sync"
          };
          const id = key3(call);
          if (seen.has(id) || Buffer.byteLength(id) > 1024) continue;
          seen.add(id);
          pending.push(call);
          if (pending.length === 96) break;
        }
        if (pending.length === 96) break;
      }
      if (pending.length === 96) break;
    }
    if (!pending.length) return;
    report.attempts = pending.length;
    const runs = trace(pending);
    for (const [i2, { status, edges }] of runs.entries()) {
      if (status !== "PASS") continue;
      const novel = edges.filter((edge) => !covered.has(edge));
      if (!novel.length) continue;
      for (const edge of novel) covered.add(edge);
      const { returns, ...check } = pending[i2];
      chosen.push(check);
      report.discoveries.push({ source: check.source, edges: novel.map((edge) => {
        const { file, line } = sites[edge >> 1];
        return { site: edge >> 1, file, line, outcome: !!(edge & 1) };
      }) });
      report.newEdges += novel.length;
      if (chosen.length === 24) break;
    }
  });
  return { checks: chosen, report };
}

// src/preflight.mjs
var import_node_fs4 = require("node:fs");
var import_node_util16 = require("node:util");

// src/followups.mjs
var import_node_util9 = require("node:util");
var kind2 = (v) => Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
var shape = (args) => args.map(kind2).join(",");
function encode(value) {
  let left = 128;
  const visited = /* @__PURE__ */ new Set();
  function safe3(v, depth) {
    if (--left < 0 || depth > 8) return false;
    if (typeof v === "number") return Math.abs(v) <= 1e6 && !Object.is(v, -0);
    if (typeof v === "string") return v.length <= 256 && v.isWellFormed();
    if (v === null || typeof v === "boolean") return true;
    if (typeof v !== "object" || visited.has(v) || Array.isArray(v) && v.length > 64) return false;
    visited.add(v);
    if (Object.getPrototypeOf(v) !== (Array.isArray(v) ? Array.prototype : Object.prototype)) return false;
    return Reflect.ownKeys(v).every((k2) => typeof k2 === "string" && k2.length <= 64 && k2.isWellFormed() && !["__proto__", "constructor", "prototype"].includes(k2) && safe3(Object.getOwnPropertyDescriptor(v, k2).value, depth + 1));
  }
  if (!safe3(value, 0)) return;
  const json = JSON.stringify(value);
  if (Buffer.byteLength(json) <= 768 && (0, import_node_util9.isDeepStrictEqual)(JSON.parse(json), value)) return json;
}
var examples = {
  number: [
    42,
    3,
    7,
    5,
    -2,
    4,
    -5,
    1.5,
    12,
    2.5,
    8,
    11,
    15,
    16,
    20,
    21,
    25,
    30,
    50,
    -10,
    3.14,
    0.01,
    0.25,
    -0.5,
    0.3,
    101,
    123,
    500,
    1001,
    1025,
    1500,
    2048,
    3600,
    6e4
  ],
  string: [
    "hello world",
    "foo",
    "abc",
    "foo-bar",
    "Hello, World!",
    "hello",
    "foo bar",
    "fooBar",
    "foo_bar",
    "Foo Bar",
    "Hello World!",
    "test",
    "  hello  ",
    "a b",
    "a-b",
    "ABC",
    "bar",
    "a_b",
    "hello-world",
    "helloWorld",
    "camelCase",
    "snake_case",
    "FOO_BAR",
    "foo.bar",
    "a.b",
    "a,b,c",
    "abc123",
    "123",
    "42",
    "1",
    "false",
    "1.2.3",
    "10px",
    "1s",
    "1m",
    "1h",
    "https://example.com",
    "test@example.com"
  ],
  text: ["caf\xE9", "\u{1F600}", "\u4F60\u597D", "\u4E2D\u6587", "\xE9", "	", "\n", "  ", "a\nb", "na\xEFve", "stra\xDFe", "\u0645\u0631\u062D\u0628\u0627", "\u6771\u4EAC"],
  array: [
    [1, 2, 3],
    [1, 2, 2, 3],
    [3, 1, 2],
    [1],
    [1, 2],
    [1, 2, 3, 4, 5],
    ["a", "b", "a"],
    [1, [2, [3]]],
    [[1, 2], [3, 4]],
    [0, 1, false, 2, "", 3, null],
    [{ id: 1 }, { id: 2 }]
  ],
  object: [{ a: 1, b: 2 }, { foo: "bar" }, { a: { b: 1 } }, { x: 1, y: 2 }, { a: null }, { a: false }],
  boolean: [true, false],
  null: []
};
var tuples = [
  [2, 3],
  [3, 2],
  [5, 2],
  [10, 2],
  [10, 3],
  [2, 2],
  [5, 10],
  [0, 1],
  [-1, 1],
  [7, 3],
  [5, 0, 10],
  [15, 0, 10],
  [-5, 0, 10],
  [0, 0, 10],
  [10, 0, 10],
  [1, 10, 2],
  ["foo", "bar"],
  ["hello", "world"],
  ["a,b,c", ","],
  ["abc", "b"],
  ["hello", 3],
  ["abc", 2],
  ["foo-bar", "-", "_"],
  ["abc", 5, "0"],
  [[1, 2, 3, 4, 5], 2],
  [[1, 2, 3, 4], 2],
  [[1, 2], [2, 3]],
  [{ a: 1 }, { b: 2 }],
  [{ a: { b: 1 } }, "a.b"],
  [{ a: 1, b: 2 }, "a"]
];
function near(v) {
  switch (kind2(v)) {
    case "number":
      return [v + 1, v - 1, -v, v / 2, v * 2];
    case "string":
      return [v.trim(), v + "!", v + v, v.replace(/[-_ ]/g, " "), v + "2", "  " + v + "  "];
    case "array":
      return [v.slice(1), [...v, ...v], [v], [...v, 0]];
    case "object":
      return [Object.fromEntries(Object.entries(v).slice(1)), { ...v, b: 2 }];
    default:
      return [];
  }
}
function* proposals(rows) {
  const { args } = rows[0];
  if (Array.isArray(args[0]) && args[0].length && args[0].every(Number.isFinite)) {
    const n2 = args[1];
    const lengths = Number.isInteger(n2) && n2 > 0 && n2 <= 8 ? [n2 - 1, n2, n2 + 1, n2 * 2, n2 * 2 + 1] : [1, 2, 3, 4, 5, 8];
    for (const length of lengths) yield args.with(0, Array.from({ length }, (_2, i2) => i2 + 1));
  }
  const values = args.map((v) => examples[kind2(v)]);
  if (args.length === 1 && typeof args[0] === "string") {
    const [words2] = values;
    values[0] = words2.flatMap((word, i2) => i2 < examples.text.length ? [word, examples.text[i2]] : [word]);
  }
  const pairs = tuples.filter((t) => shape(t) === shape(args));
  const seeds = [];
  for (const row of rows) {
    if (!seeds.some((seed) => (0, import_node_util9.isDeepStrictEqual)(seed.value, row.value))) seeds.push(row);
    if (seeds.length === 6) break;
  }
  for (const { args: args2, value } of seeds) {
    if (args2.length !== 1 || typeof args2[0] !== "string" || typeof value !== "number") continue;
    const unit = /^-?\d+(?:\.\d+)?( *[a-z%]{1,12})$/i.exec(args2[0]);
    if (unit) for (const n2 of [1, 2, 10, 1.5, 100, 0.1]) yield [n2 + unit[1]];
  }
  const changes = seeds.map((seed) => seed.args.map(near));
  const midpoints = seeds.slice(1).flatMap(({ args: other }) => args.flatMap((v, i2) => typeof v === "number" && Math.abs(v - other[i2]) > 1 && (0, import_node_util9.isDeepStrictEqual)(args.with(i2, other[i2]), other) ? [args.with(i2, Math.floor((v + other[i2]) / 2))] : []));
  for (let rank = 0; rank < Math.max(6 * seeds.length, pairs.length, ...values.map((pool) => pool.length)); rank++) {
    if (pairs[rank]) yield pairs[rank];
    if (midpoints[rank]) yield midpoints[rank];
    for (const [i2, pool] of values.entries()) {
      if (rank < pool.length) yield args.with(i2, pool[rank]);
      const seed = seeds[rank];
      if (seed && kind2(seed.value) === kind2(args[i2])) yield seed.args.with(i2, seed.value);
      const base = seeds[rank % seeds.length].args;
      const mutation = changes[rank % seeds.length][i2][Math.floor(rank / seeds.length)];
      if (mutation !== void 0) yield base.with(i2, mutation);
    }
  }
}
function* alternate(streams) {
  while (streams.length) {
    const stream = streams.shift();
    const next = stream.next();
    if (!next.done) {
      yield next.value;
      streams.push(stream);
    }
  }
}
function* signatures() {
  for (const pool of [examples.string, examples.number, examples.text, examples.array, examples.object])
    for (const x2 of pool.slice(0, 10)) yield [x2];
  yield* tuples;
  for (const span of [2, 4, 8, 10, 16]) {
    for (const x2 of [-1, span / 2, span + 1]) yield [x2, 0, span];
    yield [span, 2];
    yield [1, span];
  }
  for (const v of [
    "a",
    "abc",
    "foo",
    "hello",
    "test",
    "A",
    "Z",
    "0",
    "1",
    "123",
    "42",
    "Hello world",
    "Hello, world!",
    "foo.bar",
    "foo_bar",
    "foo-bar",
    "foo bar baz",
    "a b c",
    "  hello  ",
    "  foo bar  ",
    "a,b,c",
    "a-b-c",
    "a.b.c",
    "a_b_c",
    "a  b",
    "a\nb",
    "a	b",
    "\u4F60\u597D\u4E16\u754C",
    "\u65E5\u672C\u8A9E",
    "hello \u4E16\u754C",
    "\u3072\u3089\u304C\u306A",
    "\u30AB\u30BF\u30AB\u30CA",
    "\u4E00\u4E8C\u4E09",
    "\u5341\u4E8C",
    "\u5341",
    "\u96F6",
    "1s",
    "1m",
    "1h",
    "1d",
    "1000",
    "1.5",
    "3.14",
    "00123",
    "null",
    "true",
    "{}",
    "[]",
    "PT1S",
    "PT1H",
    "P1Y",
    "P1M",
    "P1W",
    "PT1H30M",
    "2000-01-01",
    "2020-01-01",
    "1.2.3",
    "https://example.com",
    "<b>test</b>",
    "&amp;",
    "foo/bar",
    "a+b",
    " ",
    "	",
    "\n",
    0,
    1,
    -1,
    2,
    10,
    100,
    123,
    255,
    256,
    1e3,
    1024,
    1234,
    12345,
    1234.56,
    1e6,
    [],
    [1, 2, 3],
    {},
    { a: 1 },
    { x: 1 },
    { a: 1, b: 2 },
    { foo: 1 },
    { foo: "bar" }
  ]) yield [v];
}
function* forEntry({ row, seen, shapes }, broaden = false) {
  const score = (rows) => (rows[0].args.length === row.arity ? 100 : 0) + rows.length;
  const ranked = [...shapes.values()].sort((a, b2) => score(b2) - score(a));
  function* novel(candidates2) {
    for (const args of candidates2) {
      const key4 = encode(args);
      if (!key4 || seen.has(key4)) continue;
      seen.add(key4);
      const check = { mode: row.mode, args: JSON.parse(key4), source: "explore:feedback" };
      if (row.export !== void 0) check.export = row.export;
      yield check;
    }
  }
  if (broaden) {
    if (ranked.length) yield* novel(signatures());
    return;
  }
  const queues = ranked.map((rows) => novel(proposals(rows)));
  for (const queue of queues) {
    const next = queue.next();
    if (!next.done) yield next.value;
  }
  const weighted = queues.flatMap((q, i2) => {
    const rows = ranked[i2];
    const varies = rows.some((r) => !(0, import_node_util9.isDeepStrictEqual)(r.value, rows[0].value));
    return Array((rows[0].args.length === row.arity ? 4 : 1) * (varies ? 2 : 1)).fill(q);
  });
  yield* alternate(weighted);
}
function followUps(suite, surface, first, second) {
  const groups = /* @__PURE__ */ new Map();
  for (const row of surface) {
    const name = row.export;
    if (!eligible(row) || name?.length > 100 || name === void 0 && row.mode !== "require") continue;
    groups.set(entryKey(row), { row, seen: /* @__PURE__ */ new Set(), shapes: /* @__PURE__ */ new Map() });
  }
  for (const [i2, check] of suite.checks.entries()) {
    const group = groups.get(entryKey(check));
    const { args } = check;
    if (!group || !args?.length || args.length > 4) continue;
    const key4 = encode(args);
    if (!key4) continue;
    group.seen.add(key4);
    const a = first[i2];
    if (check.aliases || check.receiver || check.project || check.setup || check.inverse || /^(conditional|roundtrip):/.test(check.source) || a?.status !== "PASS" || !["sync", "promise"].includes(a.returns) || check.returns && check.returns !== a.returns || !encode(a.value) || !(0, import_node_util9.isDeepStrictEqual)(a, second[i2])) continue;
    const id = shape(args);
    if (!group.shapes.has(id)) group.shapes.set(id, []);
    group.shapes.get(id).push({ args, value: a.value });
  }
  const result = [], entries = [...groups.values()];
  const guided2 = alternate(entries.map((group) => forEntry(group)));
  const broad = alternate(entries.map((group) => forEntry(group, true)));
  for (const [stream, limit] of [[guided2, 120], [broad, 240], [guided2, 240]]) {
    while (result.length < limit) {
      const next = stream.next();
      if (next.done) break;
      result.push(next.value);
    }
  }
  return result;
}

// src/comparison.mjs
var import_node_util10 = require("node:util");
var diffSchema = "proofship.diff.v1";
var baselineSchema = "proofship.baseline.v1";
var infrastructure = /* @__PURE__ */ new Set(["TIMEOUT", "EARLY_EXIT", "PROBE_ERROR", "UNSUPPORTED_RESULT"]);
function classify(check, before, after, learned) {
  if (infrastructure.has(before.code) || infrastructure.has(after.code)) return "UNVERIFIED";
  if (after.status !== "PASS") return before.status === "PASS" ? "REGRESSION" : "UNVERIFIED";
  if (learned && check.source.startsWith("observed:") && (check.returns !== after.returns || !(0, import_node_util10.isDeepStrictEqual)(check.equals, after.value))) return "CHANGED";
  if (before.status === "PASS" && (before.returns !== after.returns || before.inverseReturns !== after.inverseReturns)) return "REGRESSION";
  if (check.returns && after.returns !== check.returns) return "VIOLATION";
  if (Object.hasOwn(check, "equals")) {
    if (!(0, import_node_util10.isDeepStrictEqual)(after.value, check.equals)) return "VIOLATION";
    if (before.status !== "PASS" || !(0, import_node_util10.isDeepStrictEqual)(before.value, check.equals)) return "FIXED";
  }
  return before.status === "PASS" && (0, import_node_util10.isDeepStrictEqual)(before.value, after.value) ? "UNCHANGED" : "CHANGED";
}
function decide(counts) {
  if (counts.VIOLATION || counts.REGRESSION) return "FAILED";
  if (counts.BASELINE_CONFLICT) return "UNVERIFIED";
  if (counts.CHANGED || counts.FIXED) return "REVIEW";
  if (counts.UNVERIFIED) return "UNVERIFIED";
  return "UNCHANGED";
}
function assessBaseline(checks, first, second, learned) {
  const coverage = { calls: 0, expected: 0, exports: 0, loads: 0 };
  const issues = [];
  for (const [i2, check] of checks.entries()) {
    if (check.args) coverage.calls++;
    else if (check.export !== void 0 || check.callable) coverage.exports++;
    else coverage.loads++;
    if (Object.hasOwn(check, "equals")) coverage.expected++;
    const a = first[i2], b2 = second[i2];
    if (!(0, import_node_util10.isDeepStrictEqual)(a, b2)) issues.push({ index: i2 + 1, reason: "UNSTABLE" });
    else if (a.status !== "PASS") issues.push({ index: i2 + 1, reason: "INCOMPLETE", code: a.code });
    else if (["VIOLATION", "CHANGED"].includes(classify(check, a, b2, learned))) issues.push({ index: i2 + 1, reason: "CONFLICT" });
  }
  const status = ["UNSTABLE", "CONFLICT", "INCOMPLETE"].find((reason) => issues.some((item) => item.reason === reason)) ?? (coverage.calls ? "READY" : coverage.exports ? "EXPORT_ONLY" : "LOAD_ONLY");
  return { status, runs: 2, coverage, issues };
}
async function readSuite(suite) {
  const { contract, hash } = await readChecks(suite);
  const v4 = contract?.schema === "proofship.suite.v4";
  const v3 = v4 || contract?.schema === "proofship.suite.v3";
  const learned = v3 || contract?.schema === "proofship.suite.v2";
  const keys = ["schema", "package", "baselineSha256", "checks"];
  if (v3) keys.push("entries", "conflicts");
  if (learned) keys.push("required");
  if (!learned && contract?.schema !== "proofship.suite.v1" || Object.keys(contract).some((k2) => !keys.includes(k2)))
    throw Error("Invalid ProofShip comparison suite.");
  if (learned && (!Array.isArray(contract.required) || contract.required.length > (v4 ? 320 : 80) || !contract.required.every((id, i2, all) => typeof id === "string" && /^[a-f0-9]{64}$/.test(id) && (!i2 || id > all[i2 - 1])))) throw Error("Invalid automatic requirements.");
  if (v3 && (!Array.isArray(contract.entries) || contract.entries.length > 162 || !contract.entries.every((id, i2, a) => typeof id === "string" && /^(?:require|import):[\s\S]+$/.test(id) && (!i2 || id > a[i2 - 1])) || !Array.isArray(contract.conflicts) || !contract.conflicts.every((id, i2, a) => contract.required.includes(id) && (!i2 || id > a[i2 - 1]))))
    throw Error("Invalid baseline evidence.");
  validateChecks(contract.checks, true, v4);
  return { contract, hash };
}
async function compare2({ baseline, archive, suite, baselineSha256, expected, required, baselineOnly = false }) {
  for (const file of [baseline, archive])
    if (!file || /[\r\n]/.test(file) || !/\.(tgz|tar\.gz)$/i.test(file)) throw Error("Expected two npm tarballs.");
  if (!suite || ![baselineSha256, expected].every((s2) => typeof s2 === "string" && /^[0-9a-f]{64}$/.test(s2)))
    throw Error("Supply a reviewed suite and both approved SHA-256 digests.");
  const { contract, hash } = await readSuite(suite);
  const inspected = await inspect(baseline, { collect: true, nodeIndex: true });
  const { npm: old, ...prior } = inspected;
  const { npm: current2, ...next } = baselineOnly ? inspected : await inspect(archive, { collect: true, nodeIndex: true, required });
  const report = {
    schema: baselineOnly ? baselineSchema : diffSchema,
    node: process.version,
    suiteSha256: hash,
    baseline: prior,
    ...!baselineOnly && { candidate: next },
    counts: {},
    cases: []
  };
  function stop(verdict2, message) {
    return { ...report, verdict: verdict2, message };
  }
  if (prior.sha256 !== baselineSha256 || next.sha256 !== expected || contract.baselineSha256 !== baselineSha256)
    return stop("MISMATCH", "The two pins must match the archives and the suite must belong to the baseline.");
  if (prior.package.name !== next.package.name || prior.package.name !== contract.package)
    throw Error("Both packages and the suite must name the same package.");
  const missing = autoGaps(contract.checks, contract.required, contract.schema);
  if (missing.length) return { ...stop("UNVERIFIED", "Required behavior is missing."), missing };
  for (const [label, result, npm] of [["baseline", prior, old], ["candidate", next, current2]]) {
    if (result.verdict !== "PRESENT") return stop(result.verdict, "Static check blocked " + label + ".");
    const message = unsupportedReason(npm);
    if (message) return stop("UNVERIFIED", message);
  }
  const run = (root2, name) => runObservations(root2, name, contract.checks);
  const left = await withConsumer(old, run);
  const repeat = await withConsumer(old, run);
  report.baselineCheck = assessBaseline(contract.checks, left, repeat, contract.required);
  const right = baselineOnly ? repeat : await withConsumer(current2, run);
  if (await hashFile(baseline) !== baselineSha256 || await hashFile(archive) !== expected || await hashFile(suite) !== hash)
    return stop("MISMATCH", "An input changed while comparing.");
  for (const [i2, check] of contract.checks.entries()) {
    const before = left[i2], after = right[i2];
    const unstable = !(0, import_node_util10.isDeepStrictEqual)(before, repeat[i2]);
    let outcome = unstable ? "UNVERIFIED" : classify(check, before, after, contract.required);
    if (outcome === "VIOLATION" && contract.conflicts?.includes(fingerprint(check, contract.schema)))
      outcome = "BASELINE_CONFLICT";
    report.counts[outcome] = (report.counts[outcome] ?? 0) + 1;
    report.cases.push({ check, before, ...unstable && { repeat: repeat[i2] }, after, outcome });
  }
  const verdict = decide(report.counts);
  if (verdict === "UNCHANGED" && contract.required) {
    const gaps = evidenceGaps(contract.checks, contract.entries ?? [], contract.schema);
    if (gaps.length) return { ...stop("UNVERIFIED", "Insufficient independent examples."), missing: gaps.sort() };
  }
  if (verdict === "UNCHANGED" && report.baselineCheck.status !== "READY")
    return stop("UNVERIFIED", "Loads and export checks do not exercise behavior. Add at least one call with args.");
  return { ...report, verdict: baselineOnly && verdict === "UNCHANGED" ? "READY" : verdict };
}

// src/generate.mjs
var import_node_util13 = require("node:util");

// src/readme.mjs
var escapes = { n: "\n", r: "\r", t: "	", b: "\b", f: "\f", v: "\v", 0: "\0" };
function literals2(text, kind3, bindings) {
  let pos = 0;
  let remaining = 8192;
  const references = /* @__PURE__ */ new Map();
  const aliases = [];
  function take(pattern) {
    pattern.lastIndex = pos;
    const match = pattern.exec(text);
    if (match) pos = pattern.lastIndex;
    return match?.[0].trimStart();
  }
  function string() {
    const raw = take(/\s*(?:'(?:[^'\\\r\n]|\\.)*'|"(?:[^"\\\r\n]|\\.)*")/y);
    return raw?.slice(1, -1).replace(/\\(x[\da-fA-F]{2}|u[\da-fA-F]{4}|u\{[\da-fA-F]{1,6}\}|.)/g, (_2, code, offset2, source) => {
      if (code.length > 1) return String.fromCodePoint(parseInt(code.slice(1).replace("{", ""), 16));
      if (code === "0" && /\d/.test(source[offset2 + 2])) throw new SyntaxError();
      if (/^[1-9xu]$/.test(code)) throw new SyntaxError();
      return escapes[code] ?? code;
    });
  }
  function value(depth, index) {
    if (depth > 24) throw new SyntaxError();
    if (take(/\s*\[/y)) return list2(/\s*\]/y, depth + 1);
    if (take(/\s*\{/y)) return list2(/\s*\}/y, depth + 1, true);
    const str = string();
    if (str !== void 0) return str;
    const token = take(/\s*(?:(?:true|false|null)(?![$\w])|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/y);
    if (!token && bindings) {
      const local = bindings.get(take(/\s*[$A-Za-z_][$\w]*/y));
      if (local?.value === void 0 || (remaining -= local.size) < 0) throw new SyntaxError();
      if (local.value && typeof local.value === "object") {
        const first = references.get(local.value);
        if (first === void 0) references.set(local.value, depth ? null : index);
        else if (depth || first === null) throw new SyntaxError();
        else aliases.push([index, first]);
      }
      return local.value;
    }
    if (!token) throw new SyntaxError();
    const val = JSON.parse(token);
    if (Number.isInteger(val) && !Number.isSafeInteger(val))
      throw Error("README contains an unsafe integer. Use a string for integers outside \xB19007199254740991.");
    if (typeof val === "number" && (!Number.isFinite(val) || Object.is(val, -0))) {
      if (kind3 !== "expectation") throw new SyntaxError();
      throw Error("README numeric expectations must be finite and cannot be negative zero.");
    }
    return val;
  }
  function list2(end, depth, object2 = false) {
    const out = object2 ? {} : [];
    while (!take(end)) {
      if (object2) {
        const key4 = string() ?? take(/\s*[$A-Za-z_][$\w]*/y);
        if (key4 === void 0 || key4 === "__proto__" || Object.hasOwn(out, key4) || !take(/\s*:/y)) throw new SyntaxError();
        out[key4] = value(depth);
      } else out.push(value(depth, out.length));
      if (!take(/\s*,/y)) {
        if (!take(end)) throw new SyntaxError();
        break;
      }
    }
    return out;
  }
  try {
    const result = kind3 === "args" ? list2(/\s*\)/y, 0) : value(0);
    return [result, text.slice(pos).trim(), aliases];
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof RangeError)) throw error;
    return [];
  }
}
function declaration(line, name, bindings, allowSubpath = false, auto = false) {
  const esm = /^import\s+([$\w{*][$\w{},*\s]*?)\bfrom\s*(['"])([^'"]+)\2\s*;?\s*(?:\/\/.*)?$/.exec(line);
  const cjs = /^(?:const|let|var)\s+([$\w{][$\w{},:\s]*)=\s*require\(\s*(['"])([^'"]+)\2\s*\)(?:\.([$\w]+))?\s*;?\s*(?:\/\/.*)?$/.exec(line);
  if (!esm && !cjs) return false;
  const [, clause, , pkg, member] = esm ?? cjs;
  const mode = esm ? "import" : "require";
  function bind(local, key4) {
    let binding2 = null;
    if (!bindings.has(local)) {
      if (pkg === name) binding2 = { mode, key: key4 };
      else if (auto && /^(?:node:)?assert(?:\/strict)?$/.test(pkg) && [void 0, "default", "*", "strict"].includes(key4))
        binding2 = { nodeAssert: key4 === "strict" || pkg.endsWith("/strict") ? "strict" : "legacy" };
      else if (allowSubpath && esm && key4 === "default" && pkg.startsWith(name + "/") && pkg.slice(name.length + 1).split("/").every((s2) => /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(s2)))
        binding2 = { from: "." + pkg.slice(name.length) };
    }
    bindings.set(local, binding2);
  }
  let rest = clause.trim();
  const direct = /^([$\w]+)(?:\s*,\s*|$)/.exec(rest);
  if (direct) {
    bind(direct[1], esm ? "default" : member);
    rest = rest.slice(direct[0].length);
  }
  const ns = /^\*\s+as\s+([$\w]+)$/.exec(rest);
  if (ns && esm) bind(ns[1], "*");
  if (!member && rest.startsWith("{") && rest.endsWith("}")) {
    for (const field of rest.slice(1, -1).split(",")) {
      const pair = field.trim().match(esm ? /^([$\w]+)(?:\s+as\s+([$\w]+))?$/ : /^([$\w]+)(?:\s*:\s*([$\w]+))?$/);
      if (pair) bind(pair[2] ?? pair[1], pair[1]);
    }
  }
  return true;
}
function assertionPrefix(line, bindings) {
  const match = /^([$\w]+)\.(equal|strictEqual|deepEqual|deepStrictEqual)\s*\(\s*/.exec(line);
  if (!match) return;
  const [, owner, method] = match;
  const binding2 = bindings.get(owner)?.nodeAssert;
  if (!binding2) return;
  if (binding2 !== "strict" && (method === "equal" || method === "deepEqual")) return;
  return match;
}
function commentEnd(lines, index) {
  for (let i2 = index; i2 < lines.length; i2++) {
    const line = lines[i2].trim();
    if (/^(?:~~~|```)/.test(line)) return;
    const end = line.indexOf("*/", i2 === index ? 2 : 0);
    if (end >= 0) return line.slice(end + 2).trim() ? void 0 : i2;
  }
}
function continued(lines, index, strict = false) {
  while (++index < lines.length) {
    const line = lines[index].trim();
    if (!line || line.startsWith("//")) continue;
    if (!line.startsWith("/*")) return /^[.(\[+*%?:&|^/<>=!-]/.test(line) || strict && /^(?:`(?!``)|(?:in|instanceof)\b)/.test(line);
    index = commentEnd(lines, index);
    if (index === void 0) return true;
  }
  return false;
}
function multilineOutput(lines, start, args) {
  if (lines[start] !== "/*" || args.length !== 1 || typeof args[0] !== "string") return;
  const input = args[0].split("\n");
  const end = start + input.length + 1;
  if (input.length < 2 || lines[end] !== "*/" || commentEnd(lines, start) !== end) return;
  const output = lines.slice(start + 1, end);
  const indent = input[0].slice(0, input[0].length - output[0].length);
  if (!/^[ \t]+$/.test(indent) || !output.every((line, i2) => line.trim() && indent + line === input[i2])) return;
  return output.join("\n");
}
function localLiteral(lines, i2, bindings) {
  const match = /^\s*(?:const|let|var)\s+([$A-Za-z_][$\w]*)\s*=\s*(.*)$/.exec(lines[i2]);
  if (!match) return;
  const key4 = match[1];
  let input = match[2];
  if (/^[\[{]\s*$/.test(input)) {
    let depth = 1;
    while (depth && ++i2 < lines.length) {
      const line = lines[i2];
      if (input.length + line.length >= 8192 || /^\s*(?:~~~|```)/.test(line)) return;
      input += "\n" + line;
      for (const ch of line.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, "")) {
        if (ch === "{" || ch === "[") depth++;
        if (ch === "}" || ch === "]") depth--;
      }
    }
  }
  const [value, tail] = literals2(input, "local");
  if (value === void 0 || !/^;?\s*(?:\/\/.*)?$/.test(tail) || !tail.startsWith(";") && continued(lines, i2)) return;
  bindings.set(key4, bindings.has(key4) ? null : { value, size: input.length });
  return i2;
}
function labeledResult(lines, i2, comment, terminated) {
  const label = /^\/\/(?:\/<)?\s*(?:output\s*:|(?:returns|outputs)(?:\s*:|\s))/i.exec(comment);
  if (!label || !terminated && continued(lines, i2, true)) return;
  while (--i2 >= 0) {
    const prior = lines[i2].trim();
    if (!prior || prior.startsWith("//")) continue;
    if (/[=+*%?:&|^<>!,-]\s*(?:\/\/.*)?$/.test(prior)) return;
    break;
  }
  const [expected, tail] = literals2(comment.slice(label[0].length), "expectation");
  if (tail === "") return expected;
}
var targetId = (target) => target.mode + ":" + (target.key ?? "");
function propertyWrite(lines, i2, bindings, aliases, setups) {
  const line = lines[i2].trim();
  const mutation = /^([$\w]+)(?:\s*\.\s*[$\w]+|\s*\[[^\]]*\])+\s*(?:[+*/%&|^?<>-]*=(?![=>])|\+\+|--)/.exec(line);
  if (!mutation) return false;
  const local = mutation[1];
  const target = (bindings.has(local) ? bindings : aliases).get(local);
  if (target?.mode) {
    const exact = /^[$\w]+\s*\.\s*([$A-Za-z_][$\w]*)\s*=\s*([$A-Za-z_][$\w]*)\s*(;?)\s*(?:\/\/.*)?$/.exec(line);
    const from = bindings.get(exact?.[2])?.from;
    const property = exact?.[1];
    const id = targetId(target);
    const supported = bindings.has(local) && target.mode === "import" && target.key === "default" && !setups.has(id) && from && !["constructor", "prototype", "__proto__"].includes(property) && (exact[3] || !continued(lines, i2));
    setups.set(id, supported ? { property, from, export: "default" } : null);
  } else {
    if (target?.from) {
      for (const [id, setup] of setups) if (setup?.from === target.from) setups.set(id, null);
    }
    bindings.set(local, null);
  }
  return true;
}
function readmeChecks(name, markdown, hints) {
  const rows = [];
  const aliases = /* @__PURE__ */ new Map();
  if (hints) {
    if (/^[$a-zA-Z_][\w$]*$/.test(name))
      aliases.set(name, { mode: hints.mode, key: hints.mode === "import" ? "default" : void 0 });
    for (const row of hints.typed) if (row.export) aliases.set(row.export, { mode: row.mode, key: row.export });
  }
  const lines = markdown.split(/\r\n?|\n/);
  const setups = /* @__PURE__ */ new Map();
  let fence, bindings, conditional = false;
  for (let i2 = 0; i2 < lines.length && rows.length < 80; i2++) {
    const line = lines[i2].trim();
    if (!fence) {
      const open = /^(`{3,}|~{3,})\s*(\S*)/.exec(line);
      if (!open) continue;
      fence = open[1];
      if (/^(?:[cm]?js|javascript|typescript|[jt]sx|ts|node(?:js)?)?$/i.test(open[2])) bindings = /* @__PURE__ */ new Map();
      continue;
    }
    if (line.startsWith(fence) && /^(?:`+|~+)$/.test(line)) {
      fence = bindings = void 0;
      setups.clear();
      conditional = false;
      continue;
    }
    if (!bindings || !line) continue;
    if (line.startsWith("/*")) {
      const end = commentEnd(lines, i2);
      if (end === void 0) bindings = void 0;
      else i2 = end;
      continue;
    }
    if (line.startsWith("//")) {
      if (/^\/\/\s*on (?:a |the )?(?:platform|system|machine)\b/i.test(line)) conditional = true;
      continue;
    }
    const platformSpecific = conditional;
    conditional = false;
    const last = line.length <= 8192 ? localLiteral(lines, i2, bindings) : void 0;
    if (last !== void 0) {
      i2 = last;
      continue;
    }
    if (line.length > 8192 || /\/\*|`|[({\[]\s*$/.test(line.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\/\/.*|\/\*.*?\*\//g, ""))) {
      bindings = void 0;
      continue;
    }
    if (declaration(line, name, bindings, true, hints?.auto)) {
      if (hints) for (const [alias2, binding2] of bindings) aliases.set(alias2, binding2?.mode ? binding2 : null);
      continue;
    }
    if (propertyWrite(lines, i2, bindings, aliases, setups)) continue;
    const edited = /^(?:\+\+|--)\s*([$\w]+)/.exec(line)?.[1] ?? /^([$\w]+)\s*(?:[.\[]|\+\+|--|[+*/%&|^?<>-]+=)/.exec(line)?.[1];
    if (bindings.get(edited)?.value !== void 0) bindings.set(edited, null);
    if (hints?.auto && bindings.get(edited)?.mode && !/^[$\w]+\s*[.\[]/.test(line))
      bindings.get(edited).reassigned = true;
    const assertion = hints?.auto && assertionPrefix(line, bindings);
    const expression = assertion ? line.slice(assertion[0].length) : line;
    const call = /^(?:(?:(?:const|let|var)\s+)?[$\w]+\s*=\s*)?(console\.log\(\s*)?(await\s+)?([$\w]+)(?:\.([$\w]+))?\s*\(/.exec(expression);
    const alias = call?.[3];
    const inferred = !bindings.has(alias);
    const target = (inferred ? aliases : bindings).get(alias);
    const assign = /^(?:(?:const|let|var)\s+)?([$\w]+)\s*=(?!=|>)/.exec(expression);
    if (assertion && (!call || assign || inferred || call[1])) continue;
    if (assign) {
      const copy = /^\s*([$\w]+)\s*;?\s*(?:\/\/.*)?$/.exec(line.slice(assign[0].length))?.[1];
      if (typeof bindings.get(copy)?.value === "object") bindings.set(copy, null);
      bindings.set(assign[1], null);
    }
    if (!target?.mode) continue;
    const [, prefix, awaited, , member] = call;
    if (member ? target.key && !["*", "default"].includes(target.key) : target.key === "*") continue;
    let [args, suffix, shared] = literals2(expression.slice(call[0].length), "args", bindings);
    if (!args || prefix && !suffix.startsWith(")")) continue;
    if (prefix) suffix = suffix.slice(1).trim();
    let asserted;
    if (assertion) {
      if (!suffix.startsWith(",")) continue;
      const [expected, tail] = literals2(suffix.slice(1), "expectation");
      if (expected === void 0 || !/^\)\s*;?$/.test(tail) || !tail.endsWith(";") && continued(lines, i2)) continue;
      if (expected && typeof expected === "object" && !assertion[2].startsWith("deep")) continue;
      asserted = expected;
      suffix = "";
    }
    const terminated = suffix.startsWith(";");
    suffix = suffix.replace(/^;\s*/, "");
    if (suffix && !/^(?:\/\/|=>|→|===)/.test(suffix)) continue;
    if (!suffix && /^\s*(?:\??\.|\[|\()/.test(lines[i2 + 1] ?? "")) continue;
    const row = { mode: target.mode, args, source: (inferred ? "inferred:" : "") + "README:L" + (i2 + 1) };
    if (shared.length) row.aliases = shared;
    if (member ?? target.key) row.export = member ?? target.key;
    if (member) row.receiver = target.key === "default" ? "default" : "module";
    const comment = suffix || lines[i2 + 1]?.trim() || "";
    const setup = setups.get(targetId(target));
    if (setup) row.setup = setup;
    if (platformSpecific || setup === null) row.source = "conditional:" + row.source;
    else if (assertion) row.equals = asserted;
    else if (hints?.auto && !inferred && !assign && !suffix && comment === "/*" && !continued(lines, i2)) {
      const output = multilineOutput(lines, i2 + 1, args);
      if (output !== void 0) row.equals = output;
    } else if (comment.length <= 8192 && /^(?:\/\/|=>|→|===)/.test(comment)) {
      const [expected, tail] = literals2(comment.replace(/^(?:\/\/\s*)?(?:===|=>|→|=)?\s*/, ""), "expectation");
      if (tail === "" || tail === ";" || hints?.decimalStrings && typeof expected === "number" && /^,\s*not\s+-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(tail)) row.equals = expected;
      else if (hints?.auto && !inferred && !assign && !target.reassigned && (!prefix || !bindings.has("console"))) {
        const output = labeledResult(lines, i2, comment, terminated);
        if (output !== void 0) row.equals = output;
      }
    }
    if (!awaited && Object.hasOwn(row, "equals")) row.returns = "sync";
    rows.push(row);
  }
  return rows;
}

// src/version-cases.mjs
var release = /^(?:(?:0|[1-9]\d{0,14})\.){2}(?:0|[1-9]\d{0,14})$/;
function versionCases(examples2) {
  const seeds = examples2.filter((row) => typeof row.args?.[0] === "string" && release.test(row.args[0]));
  const range = seeds.find((row) => row.export === "satisfies" && typeof row.args[1] === "string" && (row.equals === void 0 || typeof row.equals === "boolean"));
  const inc = seeds.find((row) => row.export === "inc" && row.args[1] === "prerelease" && typeof row.args[2] === "string" && /^[a-z][a-z0-9-]{0,31}$/i.test(row.args[2]));
  if (!range && !inc) return;
  const related = (row) => [range, inc].some((seed) => seed && seed.mode === row.mode && seed.receiver === row.receiver);
  const handled = /* @__PURE__ */ new Set();
  const variants3 = [];
  function add(row, args, equals) {
    handled.add(row);
    const check = { ...row, args, source: "version:" + row.source, equals };
    delete check.aliases;
    if (equals === void 0) delete check.equals;
    variants3.push(check);
  }
  if (range) {
    const [major, minor] = range.args[0].split(".");
    for (const [partial, floor, upper] of [
      [major, major + ".0.0", +major + 1 + ".0.0"],
      [major + "." + minor, major + "." + minor + ".0", major + "." + (+minor + 1) + ".0"]
    ]) {
      const pre2 = floor + "-rc.1";
      const tilde = "~" + partial;
      add(range, [pre2, tilde, { includePrerelease: true }]);
      add(range, [pre2, tilde], false);
      add(range, [pre2, partial + ".x", { includePrerelease: true }], true);
      add(range, [floor, tilde], true);
      add(range, [upper + "-rc.1", tilde, { includePrerelease: true }], false);
    }
  }
  if (inc) {
    const [version2, action, label] = inc.args;
    for (const id of [label + ".next", label + ".1"]) {
      const prefix = version2 + "-" + id;
      add(inc, [prefix + ".9", action, id], prefix + ".10");
      add(inc, [prefix + ".0", action, id], prefix + ".1");
      add(inc, [prefix + "1.9", action, id], prefix + ".0");
      add(inc, [prefix + ".test.9", action, id], prefix + ".0");
    }
  }
  const stable = (range ?? inc).args[0];
  const pre = stable + "-rc.1";
  for (const [name, args, expected] of [
    ["valid", [pre], pre],
    ["clean", [" v" + pre + " "], pre],
    ["lt", [pre, stable], true],
    ["gt", [stable, pre], true]
  ]) {
    const row = examples2.find((row2) => related(row2) && row2.export === name && row2.args?.length === args.length);
    if (row) add(row, args, expected);
  }
  return {
    examples: examples2.map((row) => related(row) && row.export === "minVersion" && typeof row.equals === "string" && release.test(row.equals) ? { ...row, project: "version" } : row),
    handles: (row) => row.project === "version" || [...handled].some((seed) => seed.mode === row.mode && seed.receiver === row.receiver && seed.export === row.export),
    variants: variants3
  };
}

// src/documented-inputs.mjs
var units = /* @__PURE__ */ new Set(["years", "months", "weeks", "days", "hours", "minutes", "seconds", "milliseconds"]);
function durationShape(files) {
  let shape2;
  const returns = /* @__PURE__ */ new Set();
  let budget = 512 * 1024;
  for (const [path, bytes] of files) {
    if (!/\.d\.[cm]?ts$/.test(path) || bytes.length > budget) continue;
    budget -= bytes.length;
    const text = bytes.toString("utf8").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
    const fields = /export\s+interface\s+Duration\s*\{([^}]{1,512})\}/.exec(text)?.[1];
    if (fields) {
      const keys = fields.split(";").map((s2) => s2.trim()).filter(Boolean).map((s2) => /^(\w+)\s*:\s*number$/.exec(s2)?.[1]);
      if (shape2 || keys.length < 3 || !keys.every((k2) => units.has(k2))) return;
      shape2 = Object.fromEntries(keys.map((k2) => [k2, 0]));
    }
    for (const m2 of text.matchAll(/export\s+(?:declare\s+)?(?:function\s+(\w+)\s*\([^)]{0,384}\)\s*:|const\s+(\w+)\s*:\s*\([^)]{0,384}\)\s*=>)\s*Duration\s*;/g))
      returns.add(m2[1] ?? m2[2]);
  }
  if (shape2 && returns.size) return { shape: shape2, returns };
}
function documentedInputs(markdown, files, parsed) {
  const duration = durationShape(files);
  const clock = /current date(?: and time|\/time)/i.test(markdown) && /\bmasks?\b/i.test(markdown);
  const dateParser = /returns a Date object/i.test(markdown) && /string format/i.test(markdown);
  const limit = /only supports? ([1-9]) digits?\b/i.exec(markdown);
  const handled = /* @__PURE__ */ new Set();
  const extra = [];
  const examples2 = [];
  for (const row of parsed) {
    const [value] = row.args;
    if (duration && duration.returns.has(row.export) && row.equals && typeof row.equals === "object" && !Array.isArray(row.equals) && Object.keys(row.equals).length && Object.entries(row.equals).every(([k2, v]) => Object.hasOwn(duration.shape, k2) && typeof v === "number")) {
      examples2.push({ ...row, equals: { ...duration.shape, ...row.equals }, source: "duration:" + row.source });
      continue;
    }
    if (clock && (!row.export || row.export === "default") && !Object.hasOwn(row, "equals")) {
      if (row.args.length < 2) {
        const fixed = { ...row, args: ["2024-02-29T12:34:56Z", ...row.args], source: "fixed-date:" + row.source };
        examples2.push(fixed);
        handled.add(fixed);
        continue;
      }
      handled.add(row);
    }
    if (dateParser && row.export === "parse" && typeof value === "string" && typeof row.args[1] === "string" && !Object.hasOwn(row, "equals")) {
      const result = { ...row, project: "isoDate" };
      examples2.push(result);
      handled.add(result);
      continue;
    }
    if (limit && !row.source.startsWith("conditional:") && Number.isInteger(value) && value > 0) {
      handled.add(row);
      const max = 10 ** Number(limit[1]) - 1;
      for (const n2 of [1, 9, 10, 11, 19, 20, 21, 99, 100, 101, 1e3, max - 1, max]) {
        if (n2 > 0 && n2 <= max) extra.push({
          mode: row.mode,
          export: row.export,
          receiver: row.receiver,
          setup: row.setup,
          args: [n2, ...row.args.slice(1)],
          aliases: row.aliases,
          source: "digits:" + row.source
        });
      }
    }
    examples2.push(row);
  }
  return { examples: examples2, extra, handled, duration: !!duration };
}

// src/evidence-rules.mjs
function evidence2(name, markdown) {
  const targets = /* @__PURE__ */ new Map();
  const claims = [];
  let heading, fence, bindings;
  for (const [index, raw] of markdown.split(/\r\n?|\n/).entries()) {
    const line = raw.trim();
    const marker = /^(```+|~~~+)\s*(\S*)/.exec(line);
    if (!fence && marker) {
      fence = marker[1];
      if (/^(?:[cm]?js|javascript|typescript|ts|node)?$/i.test(marker[2])) bindings = /* @__PURE__ */ new Map();
      continue;
    }
    if (fence) {
      if (line.startsWith(fence) && /^(`+|~+)$/.test(line)) {
        fence = bindings = void 0;
        continue;
      }
      if (!bindings || !line || line.startsWith("//")) continue;
      if (line.length > 8192) {
        bindings = void 0;
        continue;
      }
      if (declaration(line, name, bindings)) continue;
      const call = /^(?:(?:(?:const|var|let)\s+)?[$\w]+\s*=\s*)?(?:console\.log\(\s*)?([$\w]+)\s*\(/.exec(line);
      const binding2 = bindings.get(call?.[1]);
      if (binding2 && binding2.key !== "*") {
        const target = { mode: binding2.mode, export: binding2.key };
        for (const key4 of new Set([call[1], target.export].filter(Boolean))) {
          const prev = targets.get(key4);
          targets.set(key4, prev === void 0 || prev?.mode === target.mode && prev.export === target.export ? target : null);
        }
      }
      if (!call || line.includes("`")) bindings = void 0;
      continue;
    }
    if (/^#{1,6}\s/.test(line)) {
      heading = /^#{1,6}\s+[`\[]?([$\w]+)(?:\]|\(|`|$)/.exec(line)?.[1];
      continue;
    }
    if (!heading || line.length > 8192) continue;
    const text = line.replace(/[`*]/g, "").trim();
    const option = /^(?:[-+]\s*)?(?:options\.)?([$\w]+)\s+\{?boolean\}?\s*:\s*(?:if|when)\s+false,?\s+(?:strip|remove)s?\s+only\s+(block|line)\s+comments(?:,\s*default\s+true)?\.?$/i.exec(text);
    const blank = /^(?:strip leading whitespace from each line (?:in a string )?and )?(?:remove|strip)s? surrounding blank lines\.?$/i.test(text);
    if (option || blank) claims.push({ heading, line: index + 1, option });
  }
  return { targets, claims };
}
function inferRules({ name, markdown }) {
  const { targets, claims } = evidence2(name, markdown);
  const comments = [], blanks = [], keys = /* @__PURE__ */ new Set();
  for (const { heading, line, option } of claims) {
    let add = function(rule, args, equals) {
      rows.push({ ...target, args, equals, source: "rule:" + rule + ":README:L" + line });
    };
    const target = targets.get(heading);
    if (!target) continue;
    const rows = option ? comments : blanks;
    if (option && comments.length < 24) {
      if (keys.has(option[1]) || ["__proto__", "constructor", "prototype"].includes(option[1])) continue;
      keys.add(option[1]);
      const removeBlock = option[2].toLowerCase() === "block";
      for (const prefix of ["", "tick();"]) {
        const block = "/*count*/", tail = "//update";
        const kept = removeBlock ? tail : block;
        const stripped = removeBlock ? block : tail;
        const args = (input) => [input, { [option[1]]: false }];
        add("comment-preserve", args(prefix + kept), prefix + kept);
        add("comment-strip", args(prefix + stripped), prefix);
        const body = prefix + "n += 2;";
        add("comment-only", args(block + body + tail), removeBlock ? body + tail : block + body);
        add("comment-only", args(body + block + "tick();" + tail), body + (removeBlock ? "tick();" + tail : block + "tick();"));
      }
    } else if (!option && !blanks.length) {
      for (const end of ["", "\n"]) {
        for (const pad of ["", " ", "	", " 	", "  \n	", "	\r\n ", "\n 	\n  "]) add("blank-lines", [pad + end], "");
        for (const body of ["alpha", "alpha\n\nbeta"]) add("blank-control", [" \n" + body + "\n	" + end], body);
      }
    }
  }
  return [...comments, ...blanks];
}

// src/value-rules.mjs
var import_node_util11 = require("node:util");
function distance(a, b2) {
  let row = Array.from({ length: b2.length + 1 }, (_2, i2) => i2);
  for (let i2 = 0; i2 < a.length; i2++) {
    const next = [i2 + 1];
    for (let j = 0; j < b2.length; j++)
      next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (a[i2] === b2[j] ? 0 : 1)));
    row = next;
  }
  return row[b2.length];
}
function merge(left, right) {
  if (Array.isArray(left) && Array.isArray(right)) return left.concat(right);
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return right;
  const result = { ...left };
  for (const [key4, value] of Object.entries(right)) result[key4] = merge(left[key4], value);
  return result;
}
function documentation(name, markdown) {
  const lines = markdown.split(/\r\n?|\n/).map((s2) => s2.trim());
  const imports = /* @__PURE__ */ new Map();
  let fence, bindings, copy;
  for (const [i2, line] of lines.entries()) {
    if (!fence) {
      const open = /^(`{3,}|~{3,})\s*(\S*)/.exec(line);
      if (!open) continue;
      fence = open[1];
      if (/^(?:[cm]?js|javascript|ts|typescript)?$/i.test(open[2])) bindings = /* @__PURE__ */ new Map();
      lines[i2] = "";
      continue;
    }
    lines[i2] = "";
    if (line.startsWith(fence) && /^[`~]+$/.test(line)) {
      fence = bindings = void 0;
      continue;
    }
    if (!bindings || line.startsWith("//")) continue;
    if (line.length > 8192 || /\/\*|`/.test(line)) {
      bindings = void 0;
      continue;
    }
    const declared = /* @__PURE__ */ new Map();
    if (declaration(line, name, declared)) {
      for (const [alias, target2] of declared) {
        bindings.set(alias, bindings.has(alias) ? null : target2);
        if (imports.has(alias) && !(0, import_node_util11.isDeepStrictEqual)(imports.get(alias), target2)) imports.set(alias, null);
        else imports.set(alias, target2);
      }
      continue;
    }
    const call = /^(?:(?:const|let|var)\s+[$\w]+\s*=\s*)?([$\w]+)\(\s*([$\w]+)\s*\)\s*;?\s*(?:\/\/.*)?$/.exec(line);
    const target = call && bindings.get(call[1]);
    if (target?.mode && target.key !== "*" && !copy && bindings.get(call[2]) === "container")
      copy = { mode: target.mode, export: target.key, source: "README:L" + (i2 + 1) };
    const assign = /^(?:(?:const|let|var)\s+)?([$\w]+)\s*=(?!=|>)\s*([[{])?/.exec(line);
    if (assign) bindings.set(assign[1], assign[2] && !bindings.has(assign[1]) ? "container" : null);
  }
  return { lines, imports, copy };
}
function valueRules({ name, markdown, examples: examples2 }) {
  const { lines, imports, copy } = documentation(name, markdown);
  const intro = lines.join("\n").split(/^#{1,6}\s+(?:usage|examples?|api|benchmarks?|performance|related)\b/im)[0].split("\n").filter((line) => !/\b(?:not|without|instead of|unlike|never)\b/i.test(line)).join("\n");
  const direct = examples2.filter((row) => !row.setup && /^README:L\d+$/.test(row.source));
  const api = (row) => JSON.stringify([row.mode, row.export, row.receiver]);
  const checks = [];
  const emitted = /* @__PURE__ */ new Set();
  function add(family, seed, inputs, solve) {
    if (emitted.has(api(seed))) return;
    emitted.add(api(seed));
    const { mode, export: key4, receiver, source } = seed;
    for (const args of inputs) checks.push({
      mode,
      export: key4,
      receiver,
      args,
      equals: solve(...args),
      source: "rule:" + family + ":" + source
    });
  }
  if (/\bdeep(?:ly)? equal(?:ity)?\b/i.test(intro) && !/\b(?:loose|coercive|unordered)\b/i.test(intro)) {
    const pairs = direct.filter((r) => r.args.length === 2 && typeof r.equals === "boolean");
    const seed = pairs.find((r) => r.equals && r.args[0] && typeof r.args[0] === "object");
    if (seed && pairs.every((r) => api(r) === api(seed) && (0, import_node_util11.isDeepStrictEqual)(...r.args) === r.equals)) add("json-equal", seed, [
      [1, "1"],
      [0, false],
      [null, ""],
      [[], {}],
      [null, null],
      [false, false],
      [{ a: 1, b: 2 }, { b: 2, a: 1 }],
      [{ a: null }, {}],
      [{ x: 1 }, { y: 1 }],
      [[1, 2], [2, 1]],
      [[1], [1, 2]],
      [{ a: [{ x: 0 }] }, { a: [{ x: false }] }],
      [{ a: [{ x: 1 }] }, { a: [{ x: 2 }] }],
      [{ a: [{ x: null }] }, { a: [{ x: null }] }]
    ], import_node_util11.isDeepStrictEqual);
  }
  if (/\blevenshtein distance\b/i.test(intro) && !/\b(?:damerau|weighted|normalized)\b/i.test(intro)) {
    const pairs = direct.filter((r) => r.args.length === 2 && Number.isInteger(r.equals) && r.args.every((s2) => typeof s2 === "string" && s2.length <= 128 && !/[\ud800-\udfff]/.test(s2)));
    const seed = pairs.find((r) => r.equals > 0);
    if (seed && pairs.every((r) => api(r) === api(seed) && distance(...r.args) === r.equals)) add("levenshtein", seed, [
      ["", ""],
      ["", "abcd"],
      ["abcd", ""],
      ["equal", "equal"],
      ["a", "A"],
      ["ab", "ba"],
      ["\u4E2D\u6587", "\u4E2D\u95F4\u6587"],
      ["caf\xE9", "cafe"],
      ["aaab", "aba"],
      ["aba", "aaab"],
      ["x y", "xy"],
      ["abc", "xyz"],
      ["prefix12tail", "prefix3tail"],
      ["a".repeat(32), "b".repeat(33)],
      ["a".repeat(64) + "z", "x" + "a".repeat(64)]
    ], distance);
  }
  if (/\bdeep (?:clones?|cop(?:y|ies))\b/i.test(intro) && /\b(?:objects?|arrays?|json)\b/i.test(intro)) {
    const objects = direct.filter((r) => r.args.length === 1 && r.args[0] && typeof r.args[0] === "object");
    const seed = copy ?? objects[0];
    if (seed && objects.every((r) => api(r) === api(seed) && (!Object.hasOwn(r, "equals") || (0, import_node_util11.isDeepStrictEqual)(r.args[0], r.equals)))) add("json-clone", seed, [
      [{}],
      [[]],
      [{ a: [0, false, "", null] }],
      [[{ x: 1 }, { x: 2 }]],
      [{ a: { b: { c: [] } } }],
      [[[], [false], { z: null }]],
      [{ "": 1, "a.b": 2, "\u6587": "\u5B57" }],
      [{ a: {}, b: [], c: -1.25 }]
    ], structuredClone);
  }
  for (const [i2, line] of lines.entries()) {
    const heading = /^#{1,6}\s+`?(?:var \w+ = )?([$\w]+)(?:\.(has|gt|gte))?\(\s*([\w$]+),\s*([\w$]+)(?:,\s*\[\w+\])?\)`?$/.exec(line);
    if (!heading) continue;
    const [, alias, method, , second] = heading;
    const target = imports.get(alias);
    if (!target) continue;
    const prose2 = lines.slice(i2 + 1, i2 + 12).join(" ").split("#")[0].replace(/`/g, "").replace(/\s+/g, " ");
    const seed = { mode: target.mode, export: target.key, source: "README:L" + (i2 + 1) };
    if (!method && target.key !== "*" && /\bmerge two objects\b.*\bdeeply\b/i.test(prose2)) {
      const pairs = [
        [{}, {}],
        [{ a: 1 }, { b: 2 }],
        [{ a: { x: 1 } }, { a: { y: 2 } }],
        [{ a: { b: { x: 1 } } }, { a: { b: { y: 2 } } }],
        [{ a: null }, { b: false }]
      ];
      if (/same key/i.test(prose2) && prose2.includes("value from " + second + " will appear"))
        pairs.push([{ a: 1 }, { a: false }], [{ a: { b: 2 } }, { a: { b: null } }]);
      if (/by default,? arrays are merged by concatenat/i.test(prose2))
        pairs.push([{ a: [1, 2] }, { a: [2, 3] }], [{ a: [{ x: 1 }] }, { a: [{ y: 2 }] }]);
      add("json-merge", seed, pairs, merge);
    }
    if (!method || !/\bsorted array\b/i.test(intro) || ![void 0, "*", "default"].includes(target.key)) continue;
    const operator = method === "gt" ? ">" : ">=";
    if (method === "has" ? !/check if a value is in the list/i.test(prose2) : !prose2.includes("index of the first value that is " + operator + ".") || !/not (?:be )?found -1/i.test(prose2)) continue;
    seed.receiver = target.key === "default" ? "default" : "module";
    seed.export = method;
    const inputs = [[0], [-4, 0, 3, 7]].flatMap((list2) => [-5, 0, 1, 3, 7, 8].map((x2) => [list2, x2]));
    add("sorted-search", seed, inputs, (list2, x2) => method === "has" ? list2.includes(x2) : list2.findIndex((n2) => method === "gt" ? n2 > x2 : n2 >= x2));
  }
  return checks;
}

// src/references.mjs
function description(markdown) {
  const lines = markdown.split(/\r\n?|\n/);
  const intro = [], signatures2 = [];
  let title = false, section = false, fence;
  for (const [i2, raw] of lines.entries()) {
    const line = raw.trim().replace(/^> ?/, "");
    if (fence) {
      if (line.startsWith(fence) && /^(?:`+|~+)$/.test(line)) fence = void 0;
      continue;
    }
    if (/^(?: {4}|\t)/.test(raw) || !line) continue;
    fence = /^(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) continue;
    if (line.length > 2048) return;
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (section || heading) {
      const signature = /^(?:#{1,6}\s+)?(`?)[$\w]+\(([^()]*)\)\1(?:\s+#+)?$/.exec(line);
      if (signature) signatures2.push(signature[2].toLowerCase().replace(/\s/g, ""));
    }
    if (heading || /^[-=]+$/.test(line)) {
      if (heading?.[1] === "#" && !title && !intro.length && !section && !/^(?:related|examples?|usage|history|alternatives?|changelog)\b/i.test(heading[2])) title = true;
      else section = true;
      continue;
    }
    if (!section && !title && !intro.length && /^=+\s*$/.test(lines[i2 + 1] ?? "")) {
      title = true;
      lines[i2 + 1] = "";
      continue;
    }
    if (section) {
      if (/^(?:only|except|never|throws?|does not|unsupported|restricted|returns? `?false`? (?:if|when)|(?:it |this function )?(?:accepts?|supports?|counts?|returns?) only)\b/i.test(line)) return;
      continue;
    }
    if (/^(?:\[?!\[[^\]]*\](?:\[[^\]]*\]|\([^)]*\))\]?(?:\[[^\]]*\]|\([^)]*\))?\s*)+$/.test(line)) continue;
    if (/^please (?:consider |support |star )/i.test(line)) continue;
    intro.push(line.replace(/`(true|null|false)`/gi, "$1").toLowerCase());
  }
  if (fence) return;
  let text = intro.join(" ").replace(/\s+/g, " ").replace(/\.$/, "");
  if (!/\b(?:not|except|only|never|throws?|returns?|unless|instead|must)\b/.test(text))
    text = text.replace(/\. (?:it'?s|this (?:module|package) is) (?:as |very )?simple\b[^.!?]{0,160}$/, "");
  return { text, signatures: signatures2 };
}
var unary2 = (values) => values.map((value) => [value]);
var words = (s2) => typeof s2 === "string" && /^[A-Za-z][a-z]*(?: [A-Za-z][a-z]*)*$/.test(s2);
var capitalize = (s2) => s2[0].toUpperCase() + s2.slice(1);
var rules2 = [
  {
    name: "object",
    arity: 1,
    description: /^(?:returns? true (?:if|when)|checks? (?:if|whether)) (?:the |a )?(?:value|input) is an object and not (?:an )?array or null$/,
    solve: (x2) => x2 !== null && typeof x2 === "object" && !Array.isArray(x2),
    inputs: () => unary2([{}, [], null, { length: 1 }, [0], { a: [] }, "", "text", 0, 1, true, false])
  },
  {
    name: "clamp",
    arity: 3,
    description: /^clamps? (?:a |the )?(?:value|number) between two (?:other )?(?:values|numbers|bounds)(?:\. (?:it'?s |this (?:module|package) is )?(?:(?:very|pretty|really|that|quite|super) )?simple(?: (?:module|package))?!?)?$/,
    solve: (x2, lo, hi) => [x2, lo, hi].every(Number.isSafeInteger) && lo < hi ? Math.min(hi, Math.max(lo, x2)) : void 0,
    inputs: () => [[0, 4], [-3, 2]].flatMap(([lo, hi]) => [lo - 1, hi + 1, lo, hi, lo + 1, hi - 1].map((x2) => [x2, lo, hi]))
  },
  {
    name: "identifier",
    arity: 1,
    description: /^converts? (?:a |the )?string of words (?:to|into) a javascript identifier$/,
    solve: (s2) => words(s2) ? s2.split(" ").map(capitalize).join("") : void 0,
    witness: (s2) => s2.includes(" ") && s2.length <= 128,
    // Preserve the example's number of words and capitalization pattern.
    inputs: (s2) => unary2(["blue", "river", "north", "field"].map((_2, offset2, list2) => s2.split(" ").map((word, i2) => {
      const next = list2[(i2 + offset2) % list2.length];
      return /^[A-Z]/.test(word) ? capitalize(next) : next;
    }).join(" ")))
  },
  {
    name: "word-count",
    arity: 1,
    description: /^word count (?:in respect of|for) cjk characters$/,
    solve: (s2) => typeof s2 === "string" && new RegExp("^(?:[a-z]+|\\p{Script=Han}+)(?: (?:[a-z]+|\\p{Script=Han}+))*$", "iu").test(s2) ? s2.match(new RegExp("[a-z]+|\\p{Script=Han}", "giu")).length : void 0,
    witness: (s2) => (s2.match(/[a-z]+/gi) ?? []).length >= 2,
    inputs: () => unary2(["sky", "green hill", "red blue green", "one two three four", "oak pine oak"])
  }
];
function grouping(markdown, entries, examples2) {
  if (entries.length !== 1 || ![1, 2].includes(entries[0].arity)) return [];
  const { mode, export: key4 } = entries[0];
  const lines = markdown.split(/\r\n?|\n/);
  const comma = (n2) => String(n2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const seen = /* @__PURE__ */ new Set();
  for (const c2 of examples2) {
    if (c2.mode !== mode || c2.export !== key4 || !c2.args || c2.setup || c2.project || c2.receiver || c2.aliases || c2.inverse || !/^README:L\d+$/.test(c2.source)) return [];
    const [n2] = c2.args;
    if (c2.args.length !== 1 || !Number.isSafeInteger(n2) || n2 < 1e3) continue;
    const line = lines[Number(c2.source.slice(8)) - 1];
    const answer = Object.hasOwn(c2, "equals") ? c2.equals : /\/\/\s*=>\s*([1-9]\d{0,2}(?:,\d{3})+)\s*$/.exec(line)?.[1];
    if (answer !== comma(n2)) return [];
    seen.add(n2);
  }
  if (seen.size < 2) return [];
  return [1e3, 1001, 9999, 1e4, 999999, 1e6].map((n2) => ({
    mode,
    ...key4 ? { export: key4 } : {},
    args: [n2],
    equals: comma(n2),
    source: "oracle:reference:grouping"
  }));
}
function referenceChecks(markdown, surface, checks) {
  const docs = description(markdown);
  if (!docs) return [];
  const examples2 = checks.filter((r) => /^(?:(?:inferred|conditional):)*README:L\d+$/.test(r.source));
  if (/^(?:a (?:micro |small )?(?:javascript )?library for )?format(?:s|ting)? numbers with (?:a )?thousands? separators?$/.test(docs.text))
    return grouping(markdown, surface, examples2);
  const rule = rules2.find((r) => r.description.test(docs.text));
  if (!rule) return [];
  for (const r of examples2) {
    if (!Array.isArray(r.args) || r.receiver || r.project || r.setup || r.aliases || r.inverse || r.source.startsWith("conditional:")) return [];
    if (rule.name === "object" && !r.args.length && !Object.hasOwn(r, "equals")) continue;
    if (r.args.length !== rule.arity) return [];
    const value = rule.solve(...r.args);
    if (value === void 0 || Object.hasOwn(r, "equals") && value !== r.equals) return [];
  }
  if (rule.name === "clamp") {
    const order = /^(?:value|number|num|x|n),(?:a,b|lo,hi|low,high|min,max|minimum,maximum|lower,upper)$/;
    if (docs.signatures.some((s2) => !order.test(s2))) return [];
  }
  const result = [];
  if (rule.name === "object" && surface.length === 1 && surface[0].mode === "require" && surface[0].export === void 0 && surface[0].arity === 1) {
    for (const c2 of examples2) if (c2.mode === "import" && c2.export === "default" && c2.args.length === 1)
      result.push({ ...c2, source: "oracle:reference:object", equals: rule.solve(c2.args[0]) });
  }
  for (const [mode, entries] of Map.groupBy(surface, (row) => row.mode)) {
    const [{ arity, export: key4 }] = entries;
    if (entries.length !== 1 || arity !== rule.arity || mode === "import" && !key4) continue;
    const local = examples2.filter((r) => r.mode === mode);
    if (local.some((r) => r.export !== key4)) continue;
    if (rule.name === "clamp" && !docs.signatures.length && !local.some(({ args: [x2, lo, hi], equals, source }) => source.startsWith("README:") && equals !== void 0 && (x2 < lo || x2 > hi))) continue;
    const witness = rule.witness && local.find((r) => /^README:L/.test(r.source) && Object.hasOwn(r, "equals") && rule.witness(...r.args));
    if (rule.witness && !witness) continue;
    for (const args of rule.inputs(witness?.args[0])) {
      const row = { mode, args, equals: rule.solve(...args), source: "oracle:reference:" + rule.name };
      if (key4 !== void 0) row.export = key4;
      result.push(row);
    }
  }
  return result.slice(0, 24);
}

// src/text-reference.mjs
var import_node_util12 = require("node:util");
function evidence3(markdown) {
  const lines = markdown.split(/\r\n?|\n/);
  const intro = [], body = [], blocks = [];
  let title = false, section = false, fence;
  for (const [i2, raw] of lines.entries()) {
    if (raw.length > 2048 || raw.includes("<!--")) return;
    const line = raw.trim().replace(/^> ?/, "");
    if (fence) {
      if (line === fence) fence = void 0;
      else blocks.at(-1).push(line);
      continue;
    }
    if (!line) continue;
    if (/^(?:    |\t)/.test(raw)) {
      if (!section) return;
      continue;
    }
    fence = /^(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (!section) return;
      blocks.push([]);
      continue;
    }
    if (/^\[!\[[^\]]*\](?:\[[^\]]*\]|\([^)]*\))\](?:\[[^\]]*\]|\([^)]*\))$/.test(line)) continue;
    if (/^#{1,6} /.test(line) || /^=+$/.test(lines[i2 + 1] ?? "")) {
      if (!title && !section && !intro.length && !/^(?:# )?(?:related|examples?|usage|history|alternatives?)\b/i.test(line) && !/^##/.test(line)) {
        title = true;
        if (!line.startsWith("#")) lines[i2 + 1] = "";
        continue;
      }
      section = true;
    }
    if (section && /^(?:except|only|never|does not|throws?|unsupported|restricted|returns? `?false`? (?:if|when)|(?:it )?(?:returns?|accepts?|supports?) only)\b/i.test(line)) return;
    (section ? body : intro).push(line);
  }
  if (!fence) return { intro: intro.join(" ").replace(/\s+/g, " ").replace(/\.$/, ""), body, blocks };
}
function newline(s2) {
  const count = s2.split("\n").length - 1;
  const windows = s2.split("\r\n").length - 1;
  if (windows * 2 !== count) return windows * 2 > count ? "\r\n" : "\n";
}
function subsequence(query, data2) {
  let i2 = 0;
  for (const c2 of data2) if (query[i2] === c2) i2++;
  return i2 === query.length;
}
function fuzzyWitness({ body, blocks }) {
  const heading = body.map((line) => /^#{1,6} `?(\w+)\(query,\s*data\)`?$/.exec(line)).filter(Boolean);
  if (heading.length !== 1) return false;
  let gaps = false, repeated = false;
  for (const block of blocks) for (const line of block) {
    if (!line.startsWith(heading[0][1] + "(")) continue;
    const matched = /^\w+\((['"])([a-z]+)\1,\s*(['"])([a-z]+)\3\);?\s*\/\/\s*(?:<-|=>)?\s*(true|false)$/.exec(line);
    if (!matched) return false;
    const [, , q, , s2, answer] = matched;
    if (subsequence(q, s2) !== (answer === "true")) return false;
    if (answer === "true" && !s2.includes(q)) gaps = true;
    if (answer === "false" && [...q].some((c2) => s2.includes(c2) && q.split(c2).length > s2.split(c2).length)) repeated = true;
  }
  return gaps && repeated;
}
function binding({ blocks }, name) {
  return blocks.some((lines) => lines.some((line, i2) => {
    const decl = /^(?:const|let|var)\s+(\w+)\s*=\s*require\((['"])([\w@./-]+)\2\)[;,]?$/.exec(line);
    return decl && decl[3] === name && lines.slice(i2 + 1).some((call) => /^(?:console\.\w+\()?(\w+)\(/.exec(call)?.[1] === decl[1]);
  }));
}
var unary3 = (strings3) => strings3.map((s2) => [s2]);
var rules3 = [
  {
    name: "whitespace",
    purpose: /^replace multiple whitespace characters with a single space$/i,
    solve: (s2) => s2.replace(/\s+/g, " "),
    inputs: (rows) => rows.some(([s2]) => /\s{2}/.test(s2)) ? unary3(["one  two", "  dawn", "dusk   ", "a   b  c", "a	 b", "x\n	y", "a\r\nb", "word", "  a  b  "]) : []
  },
  {
    name: "final-lf",
    purpose: /^remove (?:final|trailing) line feeds from a string$/i,
    solve: (s2) => s2.replace(/\n+$/, ""),
    inputs: (rows) => rows.some(([s2]) => s2.endsWith("\n")) ? unary3(["north\n", "sea\n\n\n", "a\nb\n\n", "a\n\nb", "\na\n", "a \n", "b\n ", "book"]) : []
  },
  {
    name: "newline",
    purpose: /^detect the dominant (?:newline character|line ending) (?:of|in) a string$/i,
    solve: newline,
    inputs: (rows) => rows.some(([s2]) => s2.includes("\n")) ? unary3(["a\nb", "a\r\nb", "a\r\nb\nc\r\nd", "a\nb\r\nc\nd", "a\nb\r\nc\r\n", "a\r\nb\nc\n"]) : []
  },
  {
    name: "case",
    purpose: /^remove (?:any )?existing casing from a string(?:\. part of (?:the |a )?series of \[case\] helpers)?$/i,
    solve: (s2) => (s2.includes(" ") ? s2 : s2.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ")).toLowerCase(),
    inputs: (rows) => [
      [/^[a-z]+[A-Z][a-z]+$/, "blueMoon", "longGreenField"],
      [/^[a-z]+_[a-z]+$/, "blue_moon", "long_green_field"],
      [/^[a-z]+-[a-z]+$/, "blue-moon", "long-green-field"],
      [/^[A-Z][a-z]+ [a-zA-Z ]+$/, "Blue Moon", "Green field"]
    ].flatMap(([pattern, ...values]) => rows.some(([s2]) => pattern.test(s2)) ? unary3(values) : [])
  },
  {
    name: "subsequence",
    purpose: /^fuzzy search in javascript(?:\.? fuzzy searching allows for flexibly matching a string with partial input(?:, useful for [\w ]+)?)?$/i,
    solve: subsequence,
    witness: fuzzyWitness,
    inputs: () => [
      ["spn", "spoon"],
      ["oo", "spoon"],
      ["ooo", "spoon"],
      ["oon", "spoon"],
      ["spoon", "spoon"],
      ["too", "spoon"],
      ["cap", "clasp"],
      ["xx", "clasp"],
      ["apples", "apple"]
    ]
  },
  {
    name: "deep-equality",
    purpose: /^(?:compare two objects for deep equality|node's `assert\.deepequal\(\) algorithm` as a standalone module(?:\. exactly like [^`]+ except for the fact that `\w+\(NaN, NaN\) === true`\.(?: this module is around .+ than wrapping `assert\.deepEqual\(\)` in a `try\/catch`)?)?)$/i,
    solve: (a, b2) => (0, import_node_util12.isDeepStrictEqual)(a, b2),
    witness: binding,
    inputs: () => [
      [{}, {}],
      [{ n: 1 }, { n: 2 }],
      [{ a: 1, b: 2 }, { b: 2, a: 1 }],
      [{ a: 1 }, { b: 1 }],
      [{ a: 1 }, { a: 1, b: 2 }],
      [{ a: 1, b: 2 }, { a: 1 }],
      [{ v: [1, 2] }, { v: [2, 1] }],
      [{ v: [1] }, { v: [1, 2] }],
      [{ k: [{ n: 2 }] }, { k: [{ n: 2 }] }],
      [{ k: [{ n: 2 }] }, { k: [{ n: 3 }] }]
    ]
  },
  {
    name: "regexp",
    purpose: /^escapes? the (?:regexp|regular expression) special characters ("[^\w\s]"(?:, (?:and )?"[^\w\s]")+) in (?:a )?string$/i,
    witness: binding,
    solve: (s2) => s2.replace(/[\\^$.*+?()[\]{}|/:!=]/g, "\\$&"),
    inputs: (_2, match) => {
      const marks = Array.from(match[1].matchAll(/"(.)"/g), (m2) => m2[1]);
      if (marks.some((c2) => !"\\^$.*+?()[]{}|/:!=".includes(c2))) return [];
      return unary3(["text", ...marks.map((c2) => "a" + c2 + "b" + c2), marks.join("")]);
    }
  }
];
function textReference(markdown, surface, examples2, name) {
  const docs = evidence3(markdown);
  if (!docs) return [];
  const rule = rules3.find((r) => r.purpose.test(docs.intro));
  if (!rule) return [];
  const rows = examples2.filter((r) => /^(?:(?:conditional|inferred):)*README:L\d+$/.test(r.source));
  const claims = [];
  for (const r of rows) {
    if (r.setup || r.receiver || r.inverse || r.project || r.aliases || r.source.includes("conditional:") || r.returns && r.returns !== "sync" || !Array.isArray(r.args) || r.args.length !== rule.solve.length || rule.name !== "deep-equality" && r.args.some((s2) => typeof s2 !== "string")) return [];
    if (Object.hasOwn(r, "equals")) {
      if (rule.solve(...r.args) !== r.equals) return [];
      if (r.source.startsWith("README:")) claims.push(r.args);
    }
  }
  if (rule.witness && !rule.witness(docs, name)) return [];
  if (rule.witness === binding && rows.some((r) => r.mode !== "require" || r.export !== void 0)) return [];
  const target = rows[0] ?? { mode: "require" };
  const { mode, export: key4 } = target;
  if (!["import", "require"].includes(mode) || mode === "import" && !key4 || rows.some((r) => r.mode !== mode || r.export !== key4)) return [];
  const entries = surface.filter((s2) => s2.mode === mode && s2.export === key4);
  if (entries.length !== 1 || entries[0].arity !== rule.solve.length) return [];
  if (!claims.length && (mode !== "require" || key4 || surface.filter((s2) => s2.mode === mode).length !== 1)) return [];
  return rule.inputs(claims, rule.purpose.exec(docs.intro)).slice(0, 24).map((args) => ({
    mode,
    ...key4 ? { export: key4 } : {},
    args,
    equals: rule.solve(...args),
    source: "oracle:text:" + rule.name
  }));
}

// src/oracles.mjs
function descriptions(markdown) {
  const sections = /* @__PURE__ */ new Map();
  let section = "", fence;
  for (const raw of markdown.replace(/<!--[\s\S]*?(?:-->|$)/g, "").split(/\r\n?|\n/)) {
    const line = raw.trim().replace(/^>\s*/, "");
    if (fence) {
      if (line.startsWith(fence) && /^(`+|~+)$/.test(line)) fence = void 0;
      continue;
    }
    fence = /^(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence || /^(?: {4}|\t)/.test(raw)) continue;
    const text = line.replace(/`([\w$]+)`/g, "$1").replace(/\*/g, "").trim();
    if (/^#{1,6}\s/.test(text)) {
      const heading = /^#{1,6}\s+`?([$\w]+)\([^()]*\)`?$/.exec(text);
      if (heading || !text.startsWith("# ") || sections.size || /^# (?:related|examples?|usage|history)\b/i.test(text))
        section = heading?.[1];
    } else if (section !== void 0 && text && text.length <= 512) {
      if (!sections.has(section)) sections.set(section, /* @__PURE__ */ new Set());
      const description2 = text.replace(/[.!]$/, "").replace(/\b(?:hexadecimal \(0-9, A-F, a-f\)|decimal \(0-9\)|alphabetic(?:al)? \(a-z, A-Z\))$/, (s2) => s2.split(" ")[0]);
      if (!description2.includes("\\S")) sections.get(section).add(description2.toLowerCase());
    }
  }
  return sections;
}
var types2 = /* @__PURE__ */ new Map([
  ["array", Array.isArray],
  ["integer", Number.isInteger],
  ["string", (x2) => typeof x2 === "string"],
  ["boolean", (x2) => typeof x2 === "boolean"],
  ["number", (x2) => typeof x2 === "number"],
  ["plain object", (x2) => x2 !== null && typeof x2 === "object" && !Array.isArray(x2)]
]);
var chars = /* @__PURE__ */ new Map([
  ["alphabetic", /^[a-z]$/i],
  ["alphabetical", /^[a-z]$/i],
  ["decimal", /^[0-9]$/],
  ["hexadecimal", /^[0-9a-f]$/i],
  ["alphanumeric", /^[a-z0-9]$/i],
  ["alphanumerical", /^[a-z0-9]$/i]
]);
function gcd(a, b2) {
  while (b2) [a, b2] = [b2, a % b2];
  return a;
}
var operations = [
  ["sum", /^(?:adds? two (?:numbers|integers)|returns? the sum of two (?:numbers|integers))$/, (a, b2) => a + b2],
  ["product", /^(?:multipl(?:y|ies) two (?:numbers|integers)|returns? the product of two (?:numbers|integers))$/, (a, b2) => a * b2],
  ["gcd", /^(?:returns?|computes?|finds?) the greatest common divisor of two (?:positive )?integers$/, gcd],
  ["lcm", /^(?:returns?|computes?|finds?) the least common multiple of two (?:positive )?integers$/, (a, b2) => a / gcd(a, b2) * b2]
];
function derive(text, rows) {
  const unary4 = (valid) => rows.every((r) => r.args.length === 1 && (!valid || valid(r.args[0])));
  const integers = (n2) => rows.every((r) => r.args.length === n2 && r.args.every(Number.isSafeInteger));
  const { mode, receiver, export: key4, source } = rows[0];
  function exact(name, inputs, solve) {
    if (!rows.every((r) => Object.is(solve(...r.args), r.equals))) return;
    return inputs.map((args) => ({
      mode,
      receiver,
      export: key4,
      args,
      equals: solve(...args),
      source: "oracle:rule:" + name + ":" + source
    }));
  }
  if (/^clamps? (?:a |the )?(?:number|value) (?:between two (?:values|numbers|bounds)|to (?:a |the )?(?:given )?range)$/.test(text) && integers(3) && rows.every(({ args: [, lo, hi] }) => lo < hi) && rows.some(({ args: [x2, lo, hi] }) => x2 < lo || x2 > hi)) {
    const [, lo, hi] = rows[0].args;
    const values = [lo - 1, hi + 1, lo, hi, lo + 1, hi - 1].filter(Number.isSafeInteger);
    return exact("clamp", [...new Set(values)].map((x2) => [x2, lo, hi]), (x2, a, b2) => Math.min(b2, Math.max(a, x2)));
  }
  for (const [name, pattern, solve] of operations) {
    if (pattern.test(text) && integers(2) && rows.every((r) => r.args.every((x2) => x2 > 0)) && rows.some((r) => r.args[0] !== r.args[1]) && rows.every((r) => Number.isSafeInteger(r.equals)))
      return exact(name, [[1, 1], [4, 6], [6, 4], [8, 64], [17, 17], [1071, 462], [13, 7]], solve);
  }
  const change = /^converts? (?:a |the )?string to (upper|lower)[ -]?case$/.exec(text);
  if (change && unary4((x2) => typeof x2 === "string" && /^[ -~]+$/.test(x2)) && rows.some((r) => r.args[0] !== r.equals))
    return exact(change[1], [["aZ"], ["Q"], ["z"], ["xYzABC"]], change[1] === "upper" ? (x2) => x2.toUpperCase() : (x2) => x2.toLowerCase());
  const style = /^converts? (?:a |the )?string to (camel|snake|kebab|pascal)[ -]?case$/.exec(text)?.[1];
  if (style && unary4((x2) => typeof x2 === "string" && /^[a-z]+(?: [a-z]+)*$/.test(x2)) && rows.some((r) => r.args[0].includes(" "))) {
    const inputs = [["a b"], ["a b c"], ["new year"], ["blue blue"], ["red green blue"]];
    return exact(style, inputs, (x2) => {
      if (style === "snake" || style === "kebab") return x2.replaceAll(" ", style === "snake" ? "_" : "-");
      return x2.split(" ").map((w2, i2) => i2 || style === "pascal" ? w2[0].toUpperCase() + w2.slice(1) : w2).join("");
    });
  }
  if (/^(?:formats? (?:a )?number(?:s)? with (?:commas|thousands separators)|adds? commas to (?:a )?numbers?)$/.test(text) && integers(1) && rows.every((r) => r.args[0] >= 0) && rows.some((r) => r.args[0] >= 1e3))
    return exact(
      "thousands",
      [[0], [1], [999], [1e3], [1001], [999999], [1e6]],
      (x2) => String(x2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
    );
  if (/^(?:counts?|finds?|returns?) the longest (?:repeating )?(?:streak|run) of a character$/.test(text) && rows.every((r) => r.args.length === 2 && r.args.every((s2) => typeof s2 === "string") && /^[ -~]$/.test(r.args[1])) && rows.some((r) => r.equals > 1)) {
    return exact(
      "run-length",
      ["", "b", "a", "aa", "aba", "baaab", "aabaa", "bbbaaaa"].map((s2) => [s2, "a"]),
      (s2, mark) => {
        let best = 0, current2 = 0;
        for (const ch of s2) {
          current2 = ch === mark ? current2 + 1 : 0;
          best = Math.max(best, current2);
        }
        return best;
      }
    );
  }
  if (!rows.some((r) => r.equals === true) || !rows.some((r) => r.equals === false)) return;
  const builtIn = /^(?:(?:a |an )?(?:polyfill|shim) for )?\x60?(array[.#]isarray|number[.#]isinteger)\x60?(?: for (?:older |legacy )?browsers)?$/.exec(text);
  if (builtIn) text = "checks if a value is " + (builtIn[1].startsWith("array") ? "array" : "integer");
  const single = (x2) => typeof x2 === "string" && [...x2].length === 1;
  if (/^checks? (?:if|whether) a character is (?:a )?white[ -]?space(?: character)?: \x60\\s\x60(?:, which equals .*)?$/.test(text) && unary4(single))
    return exact("whitespace", [..." 	\n\r\v\f\xA0\u200B\u2028\u2029\uFEFFx."].map((x2) => [x2]), (x2) => /\s/u.test(x2));
  const predicate = /^(?:checks? (?:if|whether)|returns? true (?:if|when)) (?:the |an? )?(?:given )?(value|input|argument|number|integer|character|char) is (?:an? )?(?:(?:\(ascii\)|ascii) )?([a-z ]+)$/.exec(text);
  if (!predicate) return;
  const [, subject, kind3] = predicate;
  if (["character", "char"].includes(subject) && chars.has(kind3) && unary4((x2) => single(x2) && (text.includes("ascii") || /^[ -~]$/.test(x2))))
    return exact(kind3, [..."0/Fg9:aZ@Gfz[A{"].map((x2) => [x2]), (x2) => chars.get(kind3).test(x2));
  if (["number", "integer"].includes(subject) && ["even", "odd"].includes(kind3) && integers(1))
    return exact(kind3, [[1], [2], [3], [18], [99], [100], [101]], (x2) => Math.abs(x2 % 2) === (kind3 === "odd" ? 1 : 0));
  if (["value", "input", "argument"].includes(subject) && types2.has(kind3) && unary4())
    return exact(kind3.replace(" ", "-"), [[], { length: 1 }, 0, "", false, null, [1], {}, "x", true, 1.5, 2].map((x2) => [x2]), types2.get(kind3));
}
function oracles({ markdown, examples: examples2 }) {
  const sections = descriptions(markdown);
  const direct = examples2.filter((r) => /^README:L\d+$/.test(r.source) && Array.isArray(r.args) && !r.setup && !r.aliases && !r.inverse && !r.project);
  const groups = Map.groupBy(direct, (r) => JSON.stringify([r.mode, r.receiver, r.export]));
  const families = [];
  for (const rows of groups.values()) {
    const prose2 = new Set(sections.get(rows[0].export));
    if (groups.size === 1) for (const line of sections.get("") ?? []) prose2.add(line);
    if ([...prose2].some((line) => /\b(?:only|except|excluding|unsupported|not|never|throws?|restricted)\b/.test(line))) continue;
    const claims = rows.filter((r) => Object.hasOwn(r, "equals"));
    if (!claims.length) continue;
    const matches = [...prose2].map((line) => derive(line, claims)).filter(Boolean);
    if (matches.length === 1) families.push(matches[0]);
  }
  const checks = [];
  for (let i2 = 0; families.some((f2) => i2 < f2.length); i2++)
    for (const family of families) if (family[i2]) checks.push(family[i2]);
  return checks;
}

// src/generate.mjs
var mutator = /^(?:enable|disable|extend|add|set|register|configure|reset|remove|delete)(?:[A-Z]|$)/;
function documentedAddition(row) {
  return row.export === "add" && row.source.startsWith("README:") && row.args.length === 2 && row.args.every(Number.isFinite) && row.equals === row.args[0] + row.args[1];
}
var strings2 = [
  "",
  "Hello World",
  "\u7528\u6237Id",
  "foo-BAZ_42",
  "\u0394\u03BF\u03BA\u03B9\u03BC\u03AE \u03A3\u039F\u03A3",
  "XMLHttpRequest2",
  "e\u0301lan",
  "\u0130stanbul Stra\xDFe",
  " a	 b\nC ",
  "\u{1F600}\u{1D49C}\u{1D7D8}",
  `A&B <x> "double" 'single'`,
  "&amp; &#65; &copy;",
  "A\xA0B",
  "\u4E2D\u6587ABC123",
  "12.3",
  "foo.bar/baz",
  "a--b__c",
  "co\xF6perate",
  "\u{1F469}\u200D\u{1F4BB}task",
  "0"
];
var numbers2 = [
  0,
  1,
  -1,
  0.1,
  -0.1,
  1.005,
  2.675,
  1e-6,
  999.99,
  1e3,
  1023,
  1024,
  1024 ** 2 - 1,
  36e5,
  864e5,
  1e-8,
  -1.25,
  999500,
  2 ** 32,
  Number.MAX_SAFE_INTEGER
];
function declarations3(manifest, files, mode) {
  const entry = manifest.exports?.["."] ?? manifest.exports;
  const candidates2 = [
    manifest.types,
    manifest.typings,
    entry?.types,
    entry?.import?.types,
    typeof entry === "string" && entry.replace(/\.[cm]?js$/, ".d.ts"),
    "index.d.ts",
    "dist/index.d.ts"
  ];
  const path = candidates2.filter((p2) => typeof p2 === "string" && /\.d\.[cm]?ts$/.test(p2)).map((p2) => p2.replace(/^\.\//, "")).find((p2) => files.has(p2));
  if (!path || files.get(path).length > 262144) return [];
  const text = files.get(path).toString("utf8").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, " ");
  const rows = [];
  const aliases = [];
  for (const list2 of text.matchAll(/(?:^|\n)export\s*\{([^}]+)\}(?!\s*from\s*['"]node:)/g)) {
    for (const part of list2[1].split(",")) {
      const value = part.trim().match(/^(\w+)(?:\s+as\s+(\w+))?$/);
      if (value) aliases.push([value[1], value[2] ?? value[1]]);
    }
  }
  for (const match of text.matchAll(/(?:^|\n)(export\s+)?(default\s+)?(?:declare\s+)?function\s+(\w+)\s*(?:<([^;()]{1,256})>)?\s*\(([^()]{0,384})\)/g)) {
    const [, exported, primary, name, generic = "", signature] = match;
    const direct = primary || new RegExp("export\\s+default\\s+" + name + "\\b").test(text);
    const alias = aliases.find(([local]) => local === name);
    if (!direct && !exported && !alias) continue;
    const key4 = direct ? mode === "require" ? void 0 : "default" : exported ? name : alias[1];
    const row = { mode, export: key4, source: "types:" + path + "#" + name };
    const params = signature.split(",").map((s2) => s2.trim()).filter(Boolean);
    const required = params.filter((p2) => !p2.includes("?:"));
    const args = required.map((param) => {
      const type = param.split(":")[1]?.trim();
      const bound = type && /^\w+$/.test(type) && generic.startsWith(type + " extends ") ? generic.slice(type.length + 9).trim() : type;
      if (bound === "string") return /^(?:char|character)\s*:/i.test(param) ? "a" : "Hello World";
      if (bound === "number") return 1;
      if (/^(?:readonly )?(?:number\[\]|Array<number>)$/.test(bound)) return [1, 2];
      if (/^(?:readonly )?(?:string\[\]|Array<string>)$/.test(bound)) return ["Hello", "World"];
    });
    if (required.at(-1)?.startsWith("...") && Array.isArray(args.at(-1))) args.push(...args.pop());
    if (!mutator.test(key4 ?? name) && args.length && args.length <= 3 && !args.includes(void 0)) row.args = args;
    else row.callable = true;
    rows.push(row);
    if (rows.length === 40) break;
  }
  for (const item of text.matchAll(/(?:^|\n)export\s+(?:declare\s+)?(?:const|class|let)\s+(\w+)/g)) {
    if (rows.length >= 40) break;
    rows.push({ mode, export: item[1], source: "types:" + path + "#" + item[1] });
  }
  for (const [, key4] of aliases) {
    if (rows.length >= 40) break;
    if (!rows.some((row) => row.export === key4)) rows.push({ mode, export: key4, source: "types:" + path + "#" + key4 });
  }
  return rows;
}
function variants2(row, duration) {
  const { args, mode, export: key4, source } = row;
  if (!args?.length || !["number", "string"].includes(typeof args[0])) return [];
  let inputs = typeof args[0] === "string" ? strings2 : numbers2;
  if (duration && typeof args[0] === "string" && /^P[T\d]/.test(args[0]))
    inputs = ["PT0S", "PT1S", "PT59S", "PT60S", "P1D", "P1DT2H", "PT5M30S"];
  else if (duration && typeof args[0] === "string" && /^\d{4}-\d\d-\d\d$/.test(args[0]))
    inputs = ["1999-12-31", "2000-01-01", "2024-02-29", "2024-03-01"];
  else if (duration && typeof args[0] === "number")
    inputs = [0, 1, 500, 999, 1e3, 59999, 6e4, 36e5, 864e5];
  else if (typeof args[0] === "string" && (row.equals === void 0 || typeof row.equals === "number")) {
    const unit = /^-?\d+(?:\.\d+)?( *(?:[kmgtp]i?b|ms|s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|weeks?|years?))$/i.exec(args[0]);
    if (unit) inputs = [0, 0.5, 1, 2, 9, 10, 59, 60, 999, 1e3, 1023, 1024].map((n2) => n2 + unit[1]);
  }
  return inputs.map((value) => ({
    mode,
    export: key4,
    receiver: row.receiver,
    source: "boundary:" + source,
    args: [value, ...args.slice(1)],
    aliases: row.aliases
  }));
}
function* decimalCases(examples2) {
  for (const row of examples2) {
    if (typeof row.equals !== "number") continue;
    for (const [i2, n2] of row.args.entries()) {
      if (typeof n2 !== "number" || !Number.isFinite(n2) || Number.isInteger(n2)) continue;
      const exponent = n2.toExponential();
      yield row;
      for (const value of [String(n2), exponent, exponent.toUpperCase()]) {
        const args = row.args.with(i2, value);
        yield { ...row, args, source: "decimal:" + row.source };
      }
    }
  }
}
function rootModes(manifest) {
  const entry = manifest.exports?.["."] ?? manifest.exports;
  if (entry?.import && entry?.require) return ["import", "require"];
  return [manifest.type === "module" || entry?.import ? "import" : "require"];
}
function generate({ manifest, files }, sha256, decimalStrings = false, auto = false, surface = [], scenarios2 = []) {
  const [mode, other] = rootModes(manifest);
  const checks = [];
  const seen = /* @__PURE__ */ new Set();
  const answers = /* @__PURE__ */ new Map();
  const keyOf = (row) => JSON.stringify([row.mode, row.receiver, row.export, row.args, row.aliases, row.inverse, row.callable, row.setup]);
  let budget = 6e4;
  function add(row) {
    const id = keyOf(row);
    if (seen.has(id) || checks.length >= 80) return false;
    const check = answers.get(id) ?? row;
    const bytes = Buffer.byteLength(JSON.stringify(check, null, 2).replace(/\n/g, "\n    "));
    if (bytes > Math.min(2048, budget)) return false;
    seen.add(id);
    checks.push(check);
    budget -= bytes + 1;
    return true;
  }
  add({ mode, source: "manifest:root" });
  if (other) add({ mode: other, source: "manifest:require" });
  const path = [...files.keys()].find((p2) => /^readme(?:\.(md|markdown))?$/i.test(p2));
  const markdown = path ? files.get(path).subarray(0, 262144).toString("utf8") : "";
  const usage = markdown.split(/^#{1,6}\s*(?:change\s*log|release notes|known issues|history)\b/im)[0];
  const typed = declarations3(manifest, files, mode);
  const parsed = readmeChecks(manifest.name, usage, { mode, typed, decimalStrings, auto }).filter((row) => !mutator.test(row.export ?? "") || documentedAddition(row));
  const context = documentedInputs(usage, files, parsed);
  const semantic = decimalStrings ? void 0 : versionCases(context.examples);
  const examples2 = semantic?.examples ?? context.examples;
  const suite = { schema: "proofship.suite.v1", package: manifest.name, baselineSha256: sha256, checks };
  const seeds = /* @__PURE__ */ new Map();
  for (const row of [...examples2, ...typed]) {
    if (row.args?.length && !row.setup && !mutator.test(row.export ?? "") && !row.source.startsWith("conditional:") && !context.handled.has(row) && !semantic?.handles(row)) {
      const id = JSON.stringify([row.mode, row.receiver, row.export, typeof row.args[0]]);
      if (!seeds.has(id) || row.args.length < seeds.get(id).args.length) seeds.set(id, row);
    }
  }
  const explicit = (row) => /^(?:duration:)?README:/.test(row.source);
  for (const row of examples2) {
    if (!Object.hasOwn(row, "equals")) continue;
    const id = keyOf(row);
    const prior = answers.get(id);
    if (!prior || !explicit(prior) && explicit(row)) {
      answers.set(id, row);
    } else if (explicit(prior) && explicit(row)) {
      if (!(0, import_node_util13.isDeepStrictEqual)(prior.equals, row.equals))
        throw Error("Conflicting README answers at " + prior.source + " and " + row.source + ".");
      if (!prior.returns && row.returns) answers.set(id, row);
    }
  }
  if (decimalStrings) {
    let hasVariant = false;
    for (const row of decimalCases(answers.values())) {
      const prior = answers.get(keyOf(row));
      if (prior && !(0, import_node_util13.isDeepStrictEqual)(prior.equals, row.equals)) throw Error("Conflicting decimal expectations.");
      if (add(row) && row.source.startsWith("decimal:")) hasVariant = true;
      if (checks.length === 80) break;
    }
    if (!hasVariant) throw Error("No usable decimal examples with numeric expectations.");
    validateChecks(checks, true);
    return suite;
  }
  const priority = (row) => !Object.hasOwn(row, "equals") ? 2 : explicit(row) ? 0 : 1;
  const selected = examples2.length > 32 ? examples2.toSorted((a, b2) => priority(a) - priority(b2)) : examples2;
  const evidence4 = { name: manifest.name, markdown: usage, examples: examples2 };
  const rules4 = [
    ...inferRules(evidence4),
    ...valueRules(evidence4),
    ...auto ? oracles(evidence4) : [],
    ...auto ? mathReference(usage, surface, examples2).filter(eligible) : [],
    ...auto ? textReference(usage, surface, examples2, manifest.name).filter(eligible) : [],
    ...surface.length ? referenceChecks(usage, surface, examples2).filter(eligible) : []
  ];
  for (const row of scenarios2) {
    if (!Object.hasOwn(row, "equals")) continue;
    const prior = answers.get(keyOf(row));
    if (prior && !(0, import_node_util13.isDeepStrictEqual)(prior.equals, row.equals))
      throw Error("Conflicting examples at " + prior.source + " and " + row.source + ".");
    if (!prior) answers.set(keyOf(row), row);
  }
  for (const row of rules4) {
    const prior = answers.get(keyOf(row));
    if (prior && /^oracle:(text|math):/.test(row.source) && !(0, import_node_util13.isDeepStrictEqual)(prior.equals, row.equals))
      throw Error("Conflicting reference and example at " + row.source + " and " + prior.source + ".");
    if (!prior) answers.set(keyOf(row), row);
  }
  for (const row of selected.slice(0, 32)) add(row);
  for (const row of rules4) add(row);
  for (const row of scenarios2)
    add(Object.hasOwn(row, "equals") ? row : { ...row, source: "explore:" + row.source });
  for (const row of typed.slice(0, 24)) add(row);
  for (const row of semantic?.variants ?? []) add(row);
  for (const row of context.extra) add(row);
  const families = [];
  for (const [key4, inverse] of [["encode", "decode"], ["escape", "unescape"], ["encodeXML", "decodeXML"]]) {
    const api = [...examples2, ...typed];
    const found = api.find((row) => row.export === key4);
    if (!found || !api.some((row) => row.export === inverse && row.mode === found.mode && row.receiver === found.receiver)) continue;
    families.push(strings2.map((value) => ({
      mode: found.mode,
      receiver: found.receiver,
      export: key4,
      inverse,
      args: [value],
      equals: value,
      source: "roundtrip:" + key4
    })));
  }
  families.push(...Array.from(seeds.values(), (row) => variants2(row, context.duration)));
  for (let i2 = 0; i2 < Math.max(strings2.length, numbers2.length) && checks.length < 80; i2++)
    for (const family of families) if (family[i2]) add(family[i2]);
  validateChecks(checks, true);
  return suite;
}

// src/reproduce.mjs
var import_promises5 = require("node:fs/promises");
var import_node_util14 = require("node:util");
var reproductionSchema = "proofship.reproduction.v1";
function reductions(check) {
  const [s2, option] = check.args;
  if (typeof s2 !== "string" || check.aliases) return [];
  const smaller = [];
  if (check.source?.startsWith("rule:blank-lines:") && check.equals === "" && /^[ \t\r\n]+$/.test(s2)) {
    const end = s2.endsWith("\n") ? "\n" : "";
    const body = end ? s2.slice(0, -1) : s2;
    for (const pad of [" ", "	"]) if (body.includes(pad)) {
      const text = (body.includes("\n") ? "\n" : "") + pad + end;
      if (text.length < s2.length) smaller.push({ ...check, args: [text] });
    }
  }
  if (check.source?.startsWith("rule:comment-preserve:") && check.equals === s2 && option && Object.keys(option).length === 1 && Object.values(option)[0] === false) {
    const comment = /(?:\/\/(\w+)|\/\*(\w+)\*\/)$/.exec(s2);
    if (comment) {
      const text = comment[1] ? "//" + comment[1][0] : "/*" + comment[2][0] + "*/";
      if (text.length < s2.length) smaller.push({ ...check, args: [text, option], equals: text });
    }
  }
  return smaller;
}
function script(name, sha256, check) {
  const data2 = JSON.stringify(JSON.stringify({ name, ...check }));
  return `// Run beside node_modules after installing the reviewed package. This script executes it.
// Source archive SHA-256 (record only, verify before installation): ${sha256}
import { createRequire } from 'node:module';
import { isDeepStrictEqual, types } from 'node:util';
const test = JSON.parse(${data2});
for (const [to, from] of test.aliases ?? []) test.args[to] = test.args[from];
const api = test.mode === 'import' ? await import(test.name) : createRequire(import.meta.url)(test.name);
const owner = test.receiver === 'default' ? api.default : api;
const fn = test.export === undefined ? owner : owner[test.export];
const result = Reflect.apply(fn, test.receiver ? owner : undefined, test.args);
let actual = result;
if (test.returns !== 'sync' || types.isPromise(result)) actual = await result;
else {
  const then = result?.then;
  if (typeof then === 'function') actual = await { then: (...args) => Reflect.apply(then, result, args) };
}
const expected = test.equals;
console.log(JSON.stringify({ expected, actual }));
if (!isDeepStrictEqual(actual, expected)) process.exitCode = 1;
`;
}
async function reproduce(file, { suite, sha256, out, case: index }) {
  if (!file || !/\.(tgz|tar\.gz)$/i.test(file) || !suite || !/^[0-9a-f]{64}$/.test(sha256) || !out?.endsWith(".mjs") || index !== void 0 && !/^[1-9]\d*$/.test(index))
    throw Error("Supply a trusted npm archive, --sha256, --suite, --out file.mjs and optionally --case N (one-based).");
  const { contract, hash } = await readSuite(suite);
  const { npm, ...report } = await inspect(file, { collect: true, nodeIndex: true });
  if (sha256 !== report.sha256 || report.verdict !== "PRESENT" || report.package.name !== contract.package || !/^[0-9a-f]{64}$/.test(contract.baselineSha256)) throw Error("Check the archive pin, package, suite and static paths.");
  const reason = unsupportedReason(npm);
  if (reason) throw Error(reason);
  const rows = contract.checks.map((check, i2) => ({ check, caseIndex: i2 + 1 })).filter(({ check: c2, caseIndex }) => (!index || caseIndex === Number(index)) && c2.args && Object.hasOwn(c2, "equals") && !c2.setup && !c2.project && c2.inverse === void 0 && !(contract.required && c2.source.startsWith("observed:")));
  if (!rows.length) throw Error("Select a direct call with a JSON expected value.");
  let attempts = 0;
  function observe(checks) {
    attempts++;
    return withConsumer(npm, (root2, name) => runObservations(root2, name, checks));
  }
  const fails = (c2, result) => result.status === "PASS" && !(0, import_node_util14.isDeepStrictEqual)(result.value, c2.equals);
  async function confirm(check) {
    const [a] = await observe([check]);
    if (fails(check, a) && (0, import_node_util14.isDeepStrictEqual)(a, (await observe([check]))[0])) return { check, actual: a.value };
  }
  const results = await observe(rows.map((r) => r.check));
  const failures = rows.filter((r, i2) => fails(r.check, results[i2]));
  const rank = ({ check }) => reductions(check).length ? check.args[0].length : 0;
  const selected = failures.sort((a, b2) => rank(b2) - rank(a))[0];
  const original = selected && await confirm(selected.check);
  if (!original) throw Error("No stable independent value mismatch for the selected case. Try another --case.");
  let reduced = original;
  for (const candidate of reductions(original.check)) {
    const verified = await confirm(candidate);
    if (verified) {
      reduced = verified;
      break;
    }
  }
  if (await hashFile(file) !== sha256 || await hashFile(suite) !== hash) throw Error("Input changed during reproduction.");
  await (0, import_promises5.writeFile)(out, script(contract.package, sha256, reduced.check), { flag: "wx" });
  return {
    schema: reproductionSchema,
    verdict: "REPRODUCED",
    candidateSha256: sha256,
    suiteSha256: hash,
    caseIndex: selected.caseIndex,
    original,
    reduced,
    attempts,
    verifiedRuns: 2
  };
}

// src/handoff.mjs
var import_node_crypto8 = require("node:crypto");
var import_promises6 = require("node:fs/promises");
var import_node_util15 = require("node:util");

// src/risk.mjs
var modes = ["require", "import"];
function learnedMode(check) {
  return modes.includes(check?.mode) && typeof check.source === "string" && check.source.startsWith("observed:") && Array.isArray(check.args) && Object.hasOwn(check, "equals") && ["sync", "promise"].includes(check.returns);
}
function repeatedLoad({ check, observations }, runs, learned) {
  return learned.has(check?.mode) && ["manifest:root", "manifest:require"].includes(check.source) && !check.args && check.export === void 0 && !check.callable && !check.setup && !check.subpath && runs >= 2 && Array.isArray(observations) && observations.length === runs && observations.every((row) => row?.status === "FAIL" && row.code === "LOAD_ERROR");
}
function riskSummary(evidence4, verdict, stage) {
  const cases = Array.isArray(evidence4?.cases) ? evidence4.cases : [];
  const runs = evidence4?.runs;
  const learned = new Set(cases.filter((row) => learnedMode(row?.check)).map((row) => row.check.mode));
  const counts = {
    wrong: 0,
    load: 0,
    changed: 0,
    conflicts: 0,
    unstable: 0,
    incomplete: 0,
    missing: Array.isArray(evidence4?.missing) ? evidence4.missing.length : 0
  };
  let unknown2 = false;
  for (const row of cases) {
    switch (row?.outcome) {
      case "WRONG_RESULT":
      case "WRONG_RETURN_KIND":
        counts.wrong++;
        break;
      case "BASELINE_CONFLICT":
        counts.conflicts++;
        break;
      case "UNSTABLE":
        counts.unstable++;
        break;
      case "OBSERVED_CHANGE":
        counts.changed++;
        break;
      case "INCOMPLETE":
        if (repeatedLoad(row, runs, learned)) counts.load++;
        else counts.incomplete++;
        break;
      case "PASS":
        if (!Array.isArray(row.observations) || row.observations.length !== runs || !row.observations.every((obs) => obs?.status === "PASS")) counts.incomplete++;
        break;
      default:
        unknown2 = true;
        counts.incomplete++;
    }
  }
  let level = "HOLD";
  if (counts.wrong || counts.load) level = "BLOCK";
  else if (!unknown2 && !counts.conflicts && !counts.unstable && ["handoff", "review"].includes(stage)) {
    if (counts.changed && verdict === "UNVERIFIED") level = "CHANGE";
    else if (!counts.changed && !counts.incomplete && !counts.missing && cases.length && Array.isArray(evidence4.missing) && evidence4.verdict === "HANDOFF" && evidence4.coverage?.calls >= 1 && (runs === 1 || runs === 2 && evidence4.coverage.expected >= 1)) {
      if (stage === "handoff" && verdict === "HANDOFF") level = "READY";
      if (stage === "review" && verdict === "PASSED" && runs === 2) level = "CLEAR";
      if (stage === "review" && verdict === "SMOKE_PASSED" && runs === 1) level = "SMOKE";
    }
  }
  return { level, counts };
}

// src/handoff.mjs
var handoffSchema = "proofship.handoff.v1";
var digest2 = (bytes) => (0, import_node_crypto8.createHash)("sha256").update(bytes).digest("hex");
var isDigest2 = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
var isPath = (value) => typeof value === "string" && value.trim() && !/[\r\n\0]/.test(value);
function evaluate(check, observations) {
  const [first] = observations;
  if (observations.some((row) => !(0, import_node_util15.isDeepStrictEqual)(first, row))) return "UNSTABLE";
  if (first.status !== "PASS") return "INCOMPLETE";
  if (check.returns && first.returns !== check.returns) return "WRONG_RETURN_KIND";
  if (Object.hasOwn(check, "equals") && !(0, import_node_util15.isDeepStrictEqual)(first.value, check.equals)) return "WRONG_RESULT";
  return "PASS";
}
async function exercise(npm, { checks, required, entries, conflicts, schema: schema2 }, policy, staticVerdict) {
  const reason = staticVerdict === "PRESENT" ? unsupportedReason(npm) : "Static inspection: " + staticVerdict;
  const runs = [];
  if (!reason) {
    for (let i2 = 0; i2 < policy.runs; i2++)
      runs.push(await withConsumer(npm, (root2, name) => runObservations(root2, name, checks)));
  }
  const coverage = { calls: 0, expected: 0 };
  const cases = checks.map((check, i2) => {
    const observations = runs.map((rows) => rows[i2]);
    let outcome = reason ? "INCOMPLETE" : evaluate(check, observations);
    if (required && check.source.startsWith("observed:") && outcome.startsWith("WRONG_"))
      outcome = "OBSERVED_CHANGE";
    if (conflicts && outcome.startsWith("WRONG_") && conflicts.includes(fingerprint(check, schema2)))
      outcome = "BASELINE_CONFLICT";
    if (outcome === "PASS" && check.args) {
      coverage.calls++;
      if (Object.hasOwn(check, "equals")) coverage.expected++;
    }
    return { check, observations, outcome };
  });
  const evidence4 = { runs: runs.length, coverage, cases, missing: [] };
  if (cases.some((row) => row.outcome === "WRONG_RESULT" || row.outcome === "WRONG_RETURN_KIND"))
    return { ...evidence4, verdict: "FAILED", message: "A stable result differs from the approved suite." };
  if (cases.some((row) => row.outcome === "BASELINE_CONFLICT"))
    return { ...evidence4, verdict: "UNVERIFIED", message: "The baseline already conflicts with this expectation." };
  if (cases.some((row) => row.outcome !== "PASS"))
    return { ...evidence4, verdict: "UNVERIFIED", message: reason || "Incomplete or unstable observations." };
  const missing = [...missingRequirements(npm.manifest.name, checks, policy), ...autoGaps(checks, required, schema2)];
  if (required && policy.profile === "publish") missing.push(...evidenceGaps(checks, entries ?? [], schema2));
  missing.sort();
  if (missing.length)
    return { ...evidence4, missing, verdict: "UNVERIFIED", message: "Required behavior is missing." };
  if (coverage.calls < policy.minCalls || coverage.expected < policy.minExpected)
    return { ...evidence4, verdict: "UNVERIFIED", message: "Insufficient calls or expected values for this policy." };
  return { ...evidence4, verdict: "HANDOFF" };
}
async function handoff({ archive, suite, expected, suiteSha256, profile, proof, out, packet, pin }) {
  const producing = out !== void 0;
  if (![archive, suite, proof].every(isPath) || !/\.(tgz|tar\.gz)$/i.test(archive) || ![expected, suiteSha256].every(isDigest2) || !["smoke", "publish"].includes(profile))
    throw Error("Supply a trusted npm archive, suite, both approved digests, profile and proof directory.");
  if (producing ? !isPath(out) || packet !== void 0 || pin !== void 0 : !isPath(packet) || !isDigest2(pin))
    throw Error("Choose an output file or a packet with its independently approved SHA-256.");
  const mismatch = (message) => ({ schema: handoffSchema, verdict: "MISMATCH", message });
  const { contract, hash } = await readSuite(suite);
  if (hash !== suiteSha256 || !isDigest2(contract.baselineSha256))
    return mismatch("Check the approved suite digest and its baseline identity.");
  const candidate = await inspect(archive, { collect: true, nodeIndex: true });
  if (candidate.sha256 !== expected || candidate.package.name !== contract.package)
    return mismatch("Candidate digest or package identity differs from approval.");
  const { loadRuntimePolicy: loadRuntimePolicy2 } = await Promise.resolve().then(() => (init_runtime_policy(), runtime_policy_exports));
  const policy = await loadRuntimePolicy2(profile, proof);
  const identity = {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    package: candidate.package,
    candidateSha256: expected,
    suiteSha256,
    baselineSha256: contract.baselineSha256,
    policy
  };
  if (!producing) {
    const info = await (0, import_promises6.lstat)(packet);
    if (!info.isFile() || info.size > 4 * 1024 * 1024) throw Error("Expected a regular packet up to 4 MiB.");
    const bytes2 = await (0, import_promises6.readFile)(packet);
    if (digest2(bytes2) !== pin) return mismatch("Packet does not match its approved digest.");
    const received = JSON.parse(bytes2.toString("utf8"));
    if (received?.schema !== handoffSchema || !(0, import_node_util15.isDeepStrictEqual)(received.identity, identity))
      return mismatch("Packet refers to different inputs, runtime or policy.");
  }
  const evidence4 = await exercise(candidate.npm, contract, policy, candidate.verdict);
  if (await hashFile(archive) !== expected || await hashFile(suite) !== suiteSha256)
    return mismatch("Candidate or suite changed during execution.");
  const body = { schema: handoffSchema, identity, ...evidence4 };
  const bytes = JSON.stringify(body) + "\n";
  const packetSha256 = digest2(bytes);
  if (producing) {
    await (0, import_promises6.writeFile)(out, bytes, { flag: "wx" });
    if (await hashFile(out) !== packetSha256) return mismatch("Written packet changed.");
  } else if (packetSha256 !== pin || await hashFile(packet) !== pin) {
    return mismatch("Fresh evidence differs from the pinned packet.");
  }
  const approved = profile === "publish" ? "PASSED" : "SMOKE_PASSED";
  const verdict = !producing && evidence4.verdict === "HANDOFF" ? approved : evidence4.verdict;
  const issues = evidence4.cases.flatMap(({ outcome, check }, i2) => outcome === "PASS" ? [] : [{ caseIndex: i2 + 1, source: check.source, outcome }]);
  return {
    schema: handoffSchema,
    verdict,
    packetSha256,
    profile,
    ...identity,
    runs: evidence4.runs,
    issues,
    risk: riskSummary(evidence4, verdict, producing ? "handoff" : "review"),
    stage: producing ? "handoff" : "review",
    cleared: verdict === "PASSED",
    coverage: evidence4.coverage,
    missing: evidence4.missing,
    ...evidence4.message && { message: evidence4.message }
  };
}

// src/preflight.mjs
var schema = "proofship.preflight.v1";
var runtimeSchema = "proofship.runtime.v1";
var exitCodes = { PRESENT: 0, PASSED: 0, HANDOFF: 0, SMOKE_PASSED: 0, READY: 0, UNCHANGED: 0, REVIEW: 1, FAILED: 1, MISSING: 1, MISMATCH: 1, ERROR: 2, UNVERIFIED: 3 };
function options2(args, spec) {
  const { values, tokens } = (0, import_node_util16.parseArgs)({ args, options: spec, tokens: true });
  if (tokens.some((t) => t.kind !== "option")) throw Error("Unexpected argument.");
  const names = tokens.map((t) => t.name).filter((name) => name !== "require");
  if (new Set(names).size !== names.length) throw Error("Duplicate option.");
  return values;
}
async function generateFile([file, ...args], learn) {
  const values = options2(args, learn ? { discover: { type: "string" }, consumers: { type: "string" }, usage: { type: "string" }, report: { type: "string" }, out: { type: "string" }, sha256: { type: "string" } } : {
    out: { type: "string" },
    "runtime-contract": { type: "boolean" },
    "decimal-strings": { type: "boolean" }
  });
  if (values["runtime-contract"] && values["decimal-strings"]) throw Error("Choose one generation mode.");
  if (!file || file.startsWith("-") || !/\.(tgz|tar\.gz)$/i.test(file)) throw Error("Expected a baseline npm tarball.");
  const { npm, sha256, verdict } = await inspect(file, { collect: true, nodeIndex: learn });
  if (learn && (sha256 !== values.sha256 || verdict !== "PRESENT"))
    throw Error("Learning requires a pinned, present baseline.");
  let suite;
  if (learn) {
    const reason = unsupportedReason(npm);
    if (reason) throw Error(reason);
    const modes2 = rootModes(npm.manifest);
    const surface = await withConsumer(npm, (root2, name) => discover(root2, name, modes2));
    const usage = scenarios(npm, surface);
    const consumers = await downstream(values.consumers, npm.manifest, surface, values.discover);
    usage.push(...consumers.calls);
    if (values.usage !== void 0) {
      const stat = (0, import_node_fs4.lstatSync)(values.usage);
      if (!stat.isFile() || stat.size > 131072 || !/\.[cm]?js$/i.test(values.usage))
        throw Error("Expected a regular consumer JS file up to 128 KiB.");
      const files = /* @__PURE__ */ new Map([["consumer/" + (0, import_node_path7.basename)(values.usage), (0, import_node_fs4.readFileSync)(values.usage)]]);
      usage.unshift(...scenarios({ manifest: npm.manifest, files, external: true }, surface));
    }
    suite = expand(generate(npm, sha256, false, true, surface, usage), surface);
    const withinDomain = chunkDomain(suite.checks);
    suite.checks = suite.checks.filter(withinDomain);
    validateChecks(suite.checks, true);
    const run = (checks) => withConsumer(npm, (root2, name) => runObservations(
      root2,
      name,
      checks.map((check) => check.args && !check.returns && !Object.hasOwn(check, "equals") ? { ...check, returns: "sync" } : check)
    ));
    const first = await run(suite.checks), second = await run(suite.checks);
    const guide = surface.length > 80 ? { checks: [], report: { skipped: "surface" } } : await guided(npm, suite.checks, first, second);
    const key4 = (c2) => JSON.stringify([c2.mode, c2.export, c2.receiver, c2.args]);
    const planned = surface.length > 80 ? [] : constrained(npm, suite, surface, first, second);
    const seen = new Set(suite.checks.map(key4));
    const extra = [];
    if (surface.length <= 80) {
      for (const c2 of [...guide.checks, ...planned, ...followUps(suite, surface, first, second)]) {
        const id = key4(c2);
        if (seen.has(id) || !withinDomain(c2)) continue;
        seen.add(id);
        extra.push(c2);
        if (extra.length === 240) break;
      }
    }
    suite = learnSuite(suite, first, second, surface.map(entryKey), "proofship.suite.v4");
    if (extra.length) {
      validateChecks(extra, true, true);
      suite = extendSuite(suite, extra, await run(extra), await run(extra));
    }
    validateChecks(suite.checks, true, true);
    if (await hashFile(file) !== sha256) throw Error("Baseline changed during learning.");
    if (values.report !== void 0) {
      const count = (prefix) => suite.checks.filter((c2) => c2.source.startsWith(prefix)).length;
      const report = {
        baselineSha256: sha256,
        usageCandidates: usage.length,
        exactUsage: count("usage:"),
        observedUsage: count("observed:explore:usage:"),
        consumers: consumers.sources,
        retainedConsumers: count("observed:explore:downstream:"),
        discovery: consumers.discovery,
        retainedFlows: suite.checks.filter((c2) => /^observed:explore:(?:usage|downstream:[a-f0-9]{64}):flow[1-8]:/.test(c2.source)).length,
        retainedReferences: count("oracle:math:") + count("oracle:text:"),
        constraintCandidates: planned.length,
        retainedConstraints: count("observed:explore:constraint:"),
        retainedPaths: count("observed:explore:path:"),
        ...guide.report
      };
      (0, import_node_fs4.writeFileSync)(values.report, JSON.stringify(report) + "\n", { flag: "wx" });
    }
  } else suite = generate(npm, sha256, values["decimal-strings"]);
  if (values["runtime-contract"]) {
    const checks = suite.checks.filter((c2) => Object.hasOwn(c2, "equals") && c2.source.startsWith("README:")).slice(0, 12).map(({ source, ...check }) => check);
    if (!checks.length) throw Error("No literal README expectations found. Review a comparison suite instead.");
    suite = { package: suite.package, checks };
  }
  if (values.out !== void 0) (0, import_node_fs4.writeFileSync)(values.out, suiteText(suite), { flag: "wx" });
  console.log(safeJson(suite));
  return 0;
}
function cliInputs([verb, archive, ...args]) {
  if (verb === "handoff" || verb === "review") {
    const string = { type: "string" };
    const v = options2(args, {
      suite: string,
      "suite-sha256": string,
      sha256: string,
      policy: string,
      proof: string,
      ...verb === "handoff" ? { out: string } : { packet: string, pin: string }
    });
    return {
      archive,
      expected: v.sha256,
      suite: v.suite,
      suiteSha256: v["suite-sha256"],
      profile: v.policy,
      proof: v.proof,
      out: v.out,
      packet: v.packet,
      pin: v.pin
    };
  }
  if (verb === "baseline") {
    if (!archive || archive.startsWith("-")) throw Error("Supply one baseline archive.");
    const v = options2(args, { suite: { type: "string" }, sha256: { type: "string" } });
    return { baselineOnly: true, baseline: archive, archive, suite: v.suite, baselineSha256: v.sha256, expected: v.sha256 };
  }
  if (verb === "diff") {
    const next = args.shift();
    if (!archive || !next || archive.startsWith("-") || next.startsWith("-")) throw Error("Supply two archives.");
    const string = { type: "string" };
    const v = options2(args, { suite: string, "baseline-sha256": string, sha256: string, require: { ...string, multiple: true } });
    return { baseline: archive, archive: next, suite: v.suite, baselineSha256: v["baseline-sha256"], expected: v.sha256, required: v.require };
  }
  if (!["inspect", "runtime"].includes(verb) || !archive || archive.startsWith("-"))
    throw Error("Use inspect <archive> or runtime <archive> --contract <file> --sha256 <digest>.");
  const values = options2(args, {
    require: { type: "string", multiple: true },
    sha256: { type: "string" },
    ...verb === "runtime" && { contract: { type: "string" } }
  });
  if (verb === "runtime" && !values.contract) throw Error("Supply exactly one --contract.");
  return { archive, required: values.require, expected: values.sha256, contract: values.contract };
}
function actionInputs(env) {
  function input(name, disabled = "disabled") {
    const keys = /* @__PURE__ */ new Set(["INPUT_" + name, "INPUT_" + name.replaceAll("-", "_")]);
    const values = [...keys].map((key4) => env[key4]).filter((v) => v !== void 0);
    if (values.length > 1) throw Error("Duplicate " + name);
    return values[0] === disabled ? void 0 : values[0];
  }
  return {
    archive: env.INPUT_ARCHIVE,
    required: (env.INPUT_REQUIRED ?? "").split(/\r?\n/).filter(Boolean),
    expected: input("EXPECTED-SHA256", "unpinned"),
    contract: input("RUNTIME-CONTRACT"),
    suite: input("SUITE"),
    baseline: input("BASELINE"),
    baselineSha256: input("BASELINE-SHA256"),
    suiteSha256: input("SUITE-SHA256"),
    proof: input("KNOLO-PROOF"),
    packet: input("PACKET"),
    pin: input("PACKET-SHA256")
  };
}
async function preflight({ archive, required, expected, contract }) {
  if (!archive?.trim() || /[\r\n]/.test(archive)) throw Error("Provide one literal archive path.");
  if (expected !== void 0 && !/^[0-9a-f]{64}$/.test(expected))
    throw Error("Expected a SHA-256 digest of 64 lowercase hexadecimal characters.");
  const execute2 = contract !== void 0;
  if (execute2 && (!contract.trim() || /[\r\n]/.test(contract) || !expected || !/\.(tgz|tar\.gz)$/i.test(archive)))
    throw Error("Runtime requires a trusted npm tarball, a contract path and an approved SHA-256.");
  const { npm, ...result } = await inspect(archive, { required, collect: execute2 });
  const mismatch = expected !== void 0 && expected !== result.sha256;
  const report = {
    ...result,
    schema: execute2 ? runtimeSchema : schema,
    verdict: mismatch ? "MISMATCH" : result.verdict,
    expectedSha256: expected
  };
  if (!execute2 || report.verdict !== "PRESENT") return report;
  const checked = await runContract(contract, npm);
  const current2 = await hashFile(archive);
  if (current2 !== expected)
    return { ...report, ...checked, verdict: "MISMATCH", sha256: current2, message: "Archive changed during runtime checks." };
  return { ...report, ...checked };
}
function safeJson(value) {
  return JSON.stringify(value).replaceAll("##[", "\\u0023#[").replaceAll("::", "\\u003a\\u003a");
}
function writeAction({
  verdict,
  sha256 = "",
  targets = [],
  skipped = [],
  message,
  expectedSha256,
  runtime,
  schema: schema2,
  stage,
  profile,
  cleared,
  packetSha256,
  coverage,
  runs
}) {
  const missing = targets.filter((t) => !t.present);
  if (schema2 === handoffSchema) {
    (0, import_node_fs4.appendFileSync)(
      process.env.GITHUB_OUTPUT,
      "stage=" + (stage ?? "review") + "\nprofile=" + (profile ?? "publish") + "\ncleared=" + (cleared === true) + "\npacket-sha256=" + (packetSha256 ?? "") + "\n"
    );
  }
  (0, import_node_fs4.appendFileSync)(
    process.env.GITHUB_OUTPUT,
    "verdict=" + verdict + "\nsha256=" + sha256 + "\nmissing-count=" + missing.length + "\nskipped-count=" + skipped.length + "\n"
  );
  if (schema2 === handoffSchema) {
    console.log(
      "ProofShip publish review",
      verdict,
      "|",
      runs ?? 0,
      "runs |",
      coverage?.calls ?? 0,
      "successful calls |",
      coverage?.expected ?? 0,
      "matched expectations"
    );
    if (message) console.log(safeJson(message));
    return;
  }
  console.log("ProofShip", verdict, "|", targets.length, "checked |", missing.length, "missing |", skipped.length, "skipped");
  if (message) console.log(safeJson(message));
  if (sha256) console.log("SHA-256", sha256);
  if (runtime) {
    console.log("Runtime", runtime.node, "| contract SHA-256", runtime.contractSha256);
    for (const check of runtime.checks) console.log("Check", safeJson(check));
  }
  if (verdict === "MISMATCH" && expectedSha256) console.log("Expected SHA-256", expectedSha256);
  for (const { path, fields } of missing) console.log("Missing", safeJson(path), safeJson(fields));
  for (const field of skipped) console.log("Skipped", safeJson(field));
  if (!targets.length && !message) console.log("No paths checked. Set the required input.");
}
async function preflightMain(args) {
  const action = !args.length && process.env.GITHUB_ACTIONS === "true";
  let outputSchema = args[0] === "baseline" ? baselineSchema : args[0] === "diff" ? diffSchema : args[0] === "runtime" ? runtimeSchema : schema;
  let report;
  try {
    if (["generate", "learn"].includes(args[0])) return await generateFile(args.slice(1), args[0] === "learn");
    if (args[0] === "reproduce") {
      outputSchema = reproductionSchema;
      const string = { type: "string" };
      const v = options2(args.slice(2), { suite: string, sha256: string, out: string, case: string });
      console.log(safeJson(await reproduce(args[1], v)));
      return 0;
    }
    const input = action ? actionInputs(process.env) : cliInputs(args);
    if (["handoff", "review"].includes(args[0]) || [input.suiteSha256, input.proof, input.packet, input.pin].some((v) => v !== void 0)) {
      outputSchema = handoffSchema;
      if (action) {
        if (input.required.length || [input.contract, input.baseline, input.baselineSha256].some((v) => v !== void 0))
          throw Error("Run the handoff review separately from static, contract and baseline options.");
        input.profile = "publish";
      }
      report = await handoff(input);
    } else if ([input.baseline, input.baselineSha256, input.suite].some((v) => v !== void 0)) {
      outputSchema = input.baselineOnly ? baselineSchema : diffSchema;
      if (input.contract !== void 0) throw Error("Run comparison and runtime checks in separate steps.");
      report = await compare2(input);
    } else {
      if (input.contract !== void 0) outputSchema = runtimeSchema;
      report = await preflight(input);
    }
  } catch (error) {
    report = { schema: outputSchema, verdict: "ERROR", message: error.message };
  }
  if (action && report.schema === handoffSchema) {
    writeAction({ ...report, sha256: report.candidateSha256 });
    console.log("Knolo review", safeJson(report));
  } else if (action && report.candidate) {
    writeAction({ ...report.candidate, verdict: report.verdict, message: report.message });
    console.log("Baseline SHA-256", report.baseline.sha256, "| suite SHA-256", report.suiteSha256);
    if (report.baselineCheck) console.log("Baseline check", safeJson(report.baselineCheck));
    console.log("Comparison", safeJson(report.counts));
    for (const [i2, row] of report.cases.entries())
      if (row.outcome !== "UNCHANGED") console.log("Check", i2 + 1, row.outcome, safeJson(row.check.source));
  } else if (action) writeAction(report);
  else console.log(safeJson(report));
  return exitCodes[report.verdict];
}

// src/action.mjs
preflightMain(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
}).catch(() => {
  console.error("ProofShip ERROR: cannot write the check result.");
  process.exitCode = 2;
});
