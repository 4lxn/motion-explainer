# Read literal type/src fields at the same object depth. Nested evidence is
# allowed. Comments, quoted code samples and citation text are never paths.
# No JavaScript runs during this scan. The player flags computed paths.
function token(v, literal) {
  if (!literal && v == "{") {
    depth++
  } else if (!literal && v == "}") {
    if (image[depth] && file[depth] != "" && file[depth] !~ /^data:/) print file[depth]
    delete image[depth]
    delete file[depth]
    if (depth) depth--
  } else if (!literal && v == ":") {
    field = prev
    prev = ""
    return
  } else if (depth && field == "type") {
    image[depth] = literal && v == "image"
  } else if (depth && field == "src") {
    file[depth] = literal ? v : ""
  }
  field = ""
  prev = v
}
{
  for (i = 1; i <= length($0); i++) {
    c = substr($0, i, 1)
    if (block) {
      if (substr($0, i, 2) == "*/") { block = 0; i++ }
    } else if (q != "") {
      if (c == "\\") {
        c = substr($0, ++i, 1)
        if (c != q && c != "/" && c != "\\") skip = 1
      } else if (c == q) {
        token(skip ? "" : value, 1)
        q = ""
        continue
      }
      # Avoid copying large data URIs, descriptions or template literals.
      if (!skip && length(value) < 4096) value = value c
      else skip = 1
    } else if (c ~ /[[:space:]]/) continue
    else if (substr($0, i, 2) == "//") break
    else if (substr($0, i, 2) == "/*") { block = 1; i++ }
    else if (c == "'" || c == "\"" || c == "`") {
      q = c; value = ""; skip = (q == "`")
    } else if (c ~ /[a-zA-Z0-9_$]/) {
      start = i
      while (substr($0, i+1, 1) ~ /[a-zA-Z0-9_$]/) i++
      token(substr($0, start, i-start+1), 0)
    } else token(c, 0)
  }
}
