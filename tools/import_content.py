"""Read the source documents and assemble the validated curriculum at build time."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COUNTS = ((3,3,2),(2,3,3),(2,2))
EXPECTED = [f"{s}.{t}.{i}" for s,topics in enumerate(COUNTS,1)
            for t,count in enumerate(topics,1) for i in range(1,count+1)]
HEADINGS = re.compile(r"^(?:## Subdomain (\d+): (.+)|### Topic (\d+\.\d+): (.+)|#### (\d+\.\d+\.\d+) (.+))$", re.M)

def normalize(body):
    # Blank lines keep display math separate from adjacent paragraphs in remark.
    return re.sub(r"(?m)^\$\$(.+?)\$\$[ \t]*$", r"\n$$\n\1\n$$\n", body).strip()

def read(path):
    source = path.read_text(encoding="utf-8")
    domain, reference = source.split("## Quick Reference Cheat Sheet", 1)
    matches = list(HEADINGS.finditer(domain))
    skills, topics, subdomains = {}, {}, {}
    for index, match in enumerate(matches):
        sub, sub_title, topic, topic_title, skill, title = match.groups()
        if sub:
            subdomains[sub] = sub_title
        elif topic:
            topics[topic] = topic_title
        else:
            stop = matches[index+1].start() if index+1 < len(matches) else len(domain)
            body = normalize(domain[match.end():stop].strip().removesuffix("---"))
            if not body or skill in skills:
                raise ValueError(f"Invalid or duplicate skill {skill} in {path.name}")
            skills[skill] = {"title":title,"body":body}
    expected_topics = [f"{s}.{t}" for s, ts in enumerate(COUNTS, 1) for t in range(1,len(ts)+1)]
    if list(skills)!=EXPECTED or list(subdomains)!=["1","2","3"] or list(topics)!=expected_topics:
        raise ValueError(f"Unexpected curriculum structure in {path.name}")
    return skills, topics, subdomains, normalize(reference)

def build():
    src = ROOT / "content"
    hi, topics, subdomains, hi_reference = read(src / "Statistical_Thinking_Fundamentals_Hinglish.md")
    en, _, _, en_reference = read(src / "Statistical_Thinking_Fundamentals_English.md")
    metadata = {
        "topics":topics,"subdomains":subdomains,
        "skills":[{"id":k,"title":hi[k]["title"]} for k in EXPECTED],
    }
    (ROOT / "src/content.generated.json").write_text(json.dumps(metadata,ensure_ascii=False),encoding="utf-8")
    lessons = {"reference":{"en":en_reference,"hi":hi_reference},
               "lessons":{k:{"en":en[k]["body"],"hi":hi[k]["body"]} for k in EXPECTED}}
    (ROOT / "backend/content.generated.json").write_text(json.dumps(lessons,ensure_ascii=False),encoding="utf-8")

if __name__ == "__main__":
    build()
