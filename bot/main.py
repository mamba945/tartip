import asyncio
import logging
import os

import httpx
from aiohttp import web
from aiogram import Bot, Dispatcher
from aiogram.filters import Command
from aiogram.types import Message

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
BACKEND_URL = os.getenv("BACKEND_URL", "http://backend:8000")

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()


@dp.message(Command("start"))
async def cmd_start(message: Message) -> None:
    user = message.from_user
    if not user or not user.username:
        await message.answer(
            "У вашего аккаунта нет username в Telegram. "
            "Установите его в настройках и попробуйте снова."
        )
        return

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.patch(
                f"{BACKEND_URL}/api/v1/teachers/register-telegram",
                json={"chat_id": user.id, "username": user.username},
            )

        if resp.status_code == 200:
            await message.answer(
                "Вы успешно привязали Telegram к своему аккаунту учителя. "
                "Теперь вы будете получать уведомления о заменах."
            )
        elif resp.status_code == 404:
            await message.answer(
                f"Учитель с username @{user.username} не найден в системе. "
                "Обратитесь к администратору школы."
            )
        else:
            logger.error("register-telegram returned %s: %s", resp.status_code, resp.text)
            await message.answer("Произошла ошибка при регистрации. Попробуйте позже.")

    except Exception as exc:
        logger.error("Failed to call register-telegram: %s", exc)
        await message.answer("Не удалось связаться с сервером. Попробуйте позже.")


async def handle_notify(request: web.Request) -> web.Response:
    data = await request.json()

    chat_id = data.get("chat_id")
    if not chat_id:
        return web.json_response({"error": "chat_id is required"}, status=400)

    date = data.get("date", "")
    subject = data.get("subject", "")
    class_name = data.get("class_name", "")
    room = data.get("room", "")

    text = (
        f"Вам назначена замена.\n"
        f"Дата: {date}\n"
        f"Предмет: {subject}\n"
        f"Класс: {class_name}\n"
        f"Кабинет: {room}"
    )

    try:
        await bot.send_message(chat_id=chat_id, text=text)
        logger.info("Notification sent to chat_id=%s", chat_id)
        return web.json_response({"ok": True})
    except Exception as exc:
        logger.error("Failed to send message to chat_id=%s: %s", chat_id, exc)
        return web.json_response({"error": str(exc)}, status=500)


async def handle_notify_cancel(request: web.Request) -> web.Response:
    data = await request.json()

    chat_id = data.get("chat_id")
    if not chat_id:
        return web.json_response({"error": "chat_id is required"}, status=400)

    date = data.get("date", "")
    subject = data.get("subject", "")
    class_name = data.get("class_name", "")

    text = (
        f"Замена отменена.\n"
        f"Дата: {date}\n"
        f"Предмет: {subject}\n"
        f"Класс: {class_name}"
    )

    try:
        await bot.send_message(chat_id=chat_id, text=text)
        logger.info("Cancel notification sent to chat_id=%s", chat_id)
        return web.json_response({"ok": True})
    except Exception as exc:
        logger.error("Failed to send cancel message to chat_id=%s: %s", chat_id, exc)
        return web.json_response({"error": str(exc)}, status=500)


async def handle_notify_original(request: web.Request) -> web.Response:
    data = await request.json()

    chat_id = data.get("chat_id")
    if not chat_id:
        return web.json_response({"error": "chat_id is required"}, status=400)

    date = data.get("date", "")
    subject = data.get("subject", "")
    class_name = data.get("class_name", "")
    substitute_teacher_name = data.get("substitute_teacher_name", "")

    text = (
        f"Ваш урок закрыт заменой.\n"
        f"Дата: {date}\n"
        f"Предмет: {subject}\n"
        f"Класс: {class_name}\n"
        f"Заменяет: {substitute_teacher_name}"
    )

    try:
        await bot.send_message(chat_id=chat_id, text=text)
        logger.info("Original teacher notification sent to chat_id=%s", chat_id)
        return web.json_response({"ok": True})
    except Exception as exc:
        logger.error("Failed to send message to chat_id=%s: %s", chat_id, exc)
        return web.json_response({"error": str(exc)}, status=500)


async def run_web_server() -> None:
    app = web.Application()
    app.router.add_post("/notify", handle_notify)
    app.router.add_post("/notify-cancel", handle_notify_cancel)
    app.router.add_post("/notify-original", handle_notify_original)

    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "0.0.0.0", 8001)
    await site.start()
    logger.info("Bot notification server started on port 8001")


async def main() -> None:
    await run_web_server()
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
