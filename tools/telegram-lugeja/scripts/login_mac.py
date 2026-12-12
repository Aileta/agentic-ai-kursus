"""Запускается ОДИН РАЗ на своём компьютере (Mac).
1) Входит в Telegram (номер телефона + код из Telegram).
2) Печатает список групп с их номерами (id) — выберите учебную.
3) Печатает строку сессии TG_SESSION — её кладут только в GitHub Secrets.
Строка сессии = полный доступ к аккаунту. Никому не отправлять, в чат не вставлять.
"""
from telethon.sync import TelegramClient
from telethon.sessions import StringSession

api_id = int(input("api_id (число с my.telegram.org): ").strip())
api_hash = input("api_hash (длинная строка оттуда же): ").strip()

with TelegramClient(StringSession(), api_id, api_hash) as client:
    print("\nВаши группы и каналы (номер → название):")
    for d in client.iter_dialogs():
        if d.is_group or d.is_channel:
            print(f"  {d.id}  →  {d.name}")
    print("\n=== TG_SESSION (скопируйте целиком, это СЕКРЕТ) ===")
    print(client.session.save())
    print("=== конец ===")
