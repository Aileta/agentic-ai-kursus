"""Выгружает новые сообщения ОДНОЙ группы Telegram в файлы репозитория.
Только чтение: ничего не отправляет, не отмечает, не вступает.
Секреты берутся из переменных окружения (GitHub Secrets):
  TG_API_ID, TG_API_HASH, TG_SESSION, TG_CHAT (номер группы, например -1001234567890)
Результат:
  data/messages.jsonl   — все сообщения по одному JSON в строке (для машин)
  data/YYYY-MM-DD.md    — читаемый лог за день (для людей и Claude)
  data/files/           — вложения (документы, фото) до MAX_MB
  data/state.json       — номер последнего выгруженного сообщения
"""
import asyncio, json, logging, os, re, time
from datetime import timezone
from pathlib import Path
from telethon import TelegramClient
from telethon.sessions import StringSession

DATA = Path(os.environ.get("DATA_DIR", "data"))
FILES = DATA / "files"
STATE = DATA / "state.json"
MAX_MB = float(os.environ.get("MAX_MB", "20"))
URL_RE = re.compile(r"https?://\S+")
# за один запуск не больше: первая выгрузка истории идёт по частям, следующий запуск продолжит
MAX_PER_RUN = int(os.environ.get("MAX_PER_RUN", "300"))
MAX_SECONDS = int(os.environ.get("MAX_SECONDS", "360"))
logging.basicConfig(level=logging.WARNING)  # видно паузы Telegram (FloodWait)


def safe(name: str) -> str:
    return re.sub(r"[^\w.\-]+", "_", name)[:120] or "file"


def load_state() -> int:
    if STATE.exists():
        return json.loads(STATE.read_text())["last_id"]
    return 0


async def main():
    chat = os.environ["TG_CHAT"].strip()
    chat = int(chat) if chat.lstrip("-").isdigit() else chat
    client = TelegramClient(StringSession(os.environ["TG_SESSION"]),
                            int(os.environ["TG_API_ID"]), os.environ["TG_API_HASH"])
    print("Подключаюсь к Telegram…", flush=True)
    await client.connect()
    if not await client.is_user_authorized():
        raise SystemExit("Сессия недействительна: заново запустите login_mac.py и обновите TG_SESSION")

    DATA.mkdir(exist_ok=True); FILES.mkdir(exist_ok=True)
    last_id = load_state()
    # новая сессия на сервере не знает группу по номеру: сначала загружаем список чатов
    await client.get_dialogs()
    print("Список чатов загружен", flush=True)
    started = time.monotonic()
    entity = await client.get_entity(chat)
    new = 0
    # reverse=True — от старых к новым; min_id — только то, чего ещё нет
    async for m in client.iter_messages(entity, min_id=last_id, reverse=True):
        sender = await m.get_sender()
        author = " ".join(filter(None, [getattr(sender, "first_name", None),
                                        getattr(sender, "last_name", None)])) \
                 or getattr(sender, "title", None) or "?"
        text = m.message or ""
        rec = {
            "id": m.id,
            "date": m.date.astimezone(timezone.utc).isoformat(),
            "author": author,
            "text": text,
            "reply_to": m.reply_to_msg_id,
            "links": URL_RE.findall(text),
            "file": None,
        }
        if m.file:
            size_mb = (m.file.size or 0) / 1e6
            kind = "видео" if (m.video or m.video_note or m.gif) else "аудио" if (m.audio or m.voice) else None
            fname = f"{m.id}_{safe(m.file.name or ('file' + (m.file.ext or '')))}"
            if kind:
                rec["file"] = f"({kind} {size_mb:.0f} МБ, не скачано: смотреть в Telegram)"
            elif not m.file.size or size_mb > MAX_MB:
                rec["file"] = f"(не скачан: размер {size_mb:.0f} МБ)"
            else:
                path = FILES / fname
                await m.download_media(file=str(path))
                if path.exists() and path.stat().st_size > MAX_MB * 1e6:  # подстраховка
                    path.unlink()
                    rec["file"] = "(не скачан: файл больше лимита)"
                else:
                    rec["file"] = f"files/{fname}"

        with open(DATA / "messages.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        day = rec["date"][:10]
        line = f"\n### {rec['date'][11:16]} UTC · {author} · #{m.id}"
        if m.reply_to_msg_id:
            line += f" (ответ на #{m.reply_to_msg_id})"
        line += "\n\n" + (text or "_(без текста)_") + "\n"
        if rec["file"]:
            line += f"\n📎 {rec['file']}\n"
        md = DATA / f"{day}.md"
        if not md.exists():
            md.write_text(f"# Группа курса — {day}\n", encoding="utf-8")
        with open(md, "a", encoding="utf-8") as f:
            f.write(line)

        last_id = m.id
        new += 1
        STATE.write_text(json.dumps({"last_id": last_id}))  # после каждого — не потеряем при сбое
        if new % 50 == 0:
            print(f"  …{new} сообщений", flush=True)
        if new >= MAX_PER_RUN or time.monotonic() - started > MAX_SECONDS:
            print("Лимит запуска: остальное — в следующий раз", flush=True)
            break

    await client.disconnect()
    print(f"Новых сообщений: {new}, последнее #{last_id}")


if __name__ == "__main__":
    asyncio.run(main())
