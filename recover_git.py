"""Read git objects directly without using git CLI"""
import zlib
import os
import struct

GIT_DIR = r"d:\An\learning_with_ai\frontend\.git"

def read_object(sha):
    """Read a git object by SHA hash"""
    path = os.path.join(GIT_DIR, "objects", sha[:2], sha[2:])
    if not os.path.exists(path):
        # Check pack files
        return None, None
    with open(path, "rb") as f:
        raw = zlib.decompress(f.read())
    # Format: "type size\0content"
    null_idx = raw.index(b'\x00')
    header = raw[:null_idx].decode('ascii')
    content = raw[null_idx+1:]
    obj_type = header.split(' ')[0]
    return obj_type, content

def parse_tree(content):
    """Parse a git tree object"""
    entries = []
    i = 0
    while i < len(content):
        # Format: mode name\0sha(20 bytes)
        null_idx = content.index(b'\x00', i)
        mode_name = content[i:null_idx].decode('ascii')
        sha_bytes = content[null_idx+1:null_idx+21]
        sha = sha_bytes.hex()
        parts = mode_name.split(' ', 1)
        mode = parts[0]
        name = parts[1]
        entries.append((mode, name, sha))
        i = null_idx + 21
    return entries

def list_tree(sha, prefix=""):
    """Recursively list all files in a tree"""
    obj_type, content = read_object(sha)
    if obj_type is None:
        print(f"  [PACKED] {sha} - cannot read from pack files")
        return []
    if obj_type != "tree":
        return []
    entries = parse_tree(content)
    files = []
    for mode, name, entry_sha in entries:
        full_path = f"{prefix}{name}" if prefix else name
        if mode.startswith("4"):  # directory
            files.extend(list_tree(entry_sha, full_path + "/"))
        else:
            files.append((full_path, entry_sha, mode))
    return files

# Read commit 806ac81f
commit_sha = "806ac81fc5796ac21d69f21b4d451652f5242788"
init_sha = "3faf5f3c263ed463caec74e428c89dc81bdadad0"

print("=== Reading copilot commit 806ac81f ===")
obj_type, content = read_object(commit_sha)
if obj_type:
    print(f"Type: {obj_type}")
    print(f"Content preview: {content[:500].decode('utf-8', errors='replace')}")
    
    # Extract tree SHA from commit
    lines = content.decode('utf-8', errors='replace').split('\n')
    tree_sha = None
    for line in lines:
        if line.startswith("tree "):
            tree_sha = line.split(" ")[1]
            break
    
    if tree_sha:
        print(f"\nTree SHA: {tree_sha}")
        print("\n=== Files in copilot commit ===")
        files = list_tree(tree_sha)
        for path, sha, mode in files:
            print(f"  {path}")
        print(f"\nTotal files: {len(files)}")
else:
    print("Could not read commit object!")

print("\n\n=== Reading initial commit 3faf5f3c ===")
obj_type2, content2 = read_object(init_sha)
if obj_type2:
    lines2 = content2.decode('utf-8', errors='replace').split('\n')
    tree_sha2 = None
    for line in lines2:
        if line.startswith("tree "):
            tree_sha2 = line.split(" ")[1]
            break
    if tree_sha2:
        print(f"Tree SHA: {tree_sha2}")
        files2 = list_tree(tree_sha2)
        for path, sha, mode in files2:
            print(f"  {path}")
        print(f"\nTotal files: {len(files2)}")
