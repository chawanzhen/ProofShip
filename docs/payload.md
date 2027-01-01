# What counts as the same payload?

ProofShip compares a tree of regular files. If a release team repacks a tested folder as a ZIP, compression level, entry order, timestamps and empty directories can change without changing the result. Renaming the top-level folder **inside** the ZIP changes every affected path. To compare a directory directly, archive its contents at the ZIP root.

## Identity

1. For a single file, use its basename. For a directory or ZIP, use each file's relative path with forward slashes. Nested archives stay opaque. The top-level filename extension `.zip` selects archive mode, ignoring case.
2. Hash the uncompressed bytes of each file with SHA-256. Retain the exact byte count. Sort the rows by path in ascending UTF-8 byte order.
3. Serialize the array with JavaScript `JSON.stringify`, with row keys in the order `path`, `sha256`, `size`. Hash the resulting UTF-8 bytes with SHA-256. Both digest levels use lowercase hex.

For example, a single zero-byte file named `a` produces this digest input, without a trailing newline.

```json
[{"path":"a","sha256":"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855","size":0}]
```

The identity excludes permissions, timestamps, ZIP comments and the outer ZIP filename. Check executable bits or signatures independently if your deployment depends on them. Use a stable directory while recording and checking. A filesystem walk cannot guarantee a transactionally consistent snapshot of concurrent edits.

## Supported inputs

- At least one regular file. Up to 10,000 entries per input tree, including explicit directories. Up to 1 GiB of uncompressed file data and 1,088 MiB for the archive itself.
- Use NFC names with up to 64 components, 255 UTF-8 bytes per component and 1,024 bytes per path. Avoid Windows device names, conflicting case, duplicate entries, trailing dots or spaces, dot segments and characters reserved by Windows. Symlinks, junctions and multiply linked files are outside this profile.
- Use a classic single-volume ZIP with stored or deflated data. Use ASCII names or set the UTF-8 flag for non-ASCII names. For example, run `7z a -tzip -mcu=on ../release.zip .` from the build folder with a **fresh** destination ZIP. ZIP64, encrypted entries, self-extracting prefixes and nonstandard padding are outside this profile.

The reader processes ZIP members as streams without writing them to disk. It checks CRC and sizes, compares local headers with the index and checks member boundaries and data descriptors. This is a file-content comparison. It does not certify arbitrary archives for extraction, authenticate the creator or establish that the tests cover the features a user needs.
