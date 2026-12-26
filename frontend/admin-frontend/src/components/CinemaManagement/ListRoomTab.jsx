import React, { useState } from "react";
import { Box, Button, Tooltip } from "@mui/material";
import AddCircleOutlineOutlinedIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import EventSeatOutlinedIcon from "@mui/icons-material/EventSeatOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import RoomModal from "./RoomModal.jsx";
import { getRoomStatusLabel, getRoomTypeLabel } from "../../constants/roomOptions.js";

export default function ListRoomTab({ rooms = [], cinemaId, cinemaName }) {
    const [openRoomModal, setOpenRoomModal] = useState(false);
    const [modalMode, setModalMode] = useState("add");
    const [modalTab, setModalTab] = useState(0);
    const [selectedRoom, setSelectedRoom] = useState(null);

    const handleAddClick = () => {
        setModalMode("add");
        setSelectedRoom(null);
        setModalTab(0);
        setOpenRoomModal(true);
    };

    const handleEditClick = (room) => {
        setModalMode("edit");
        setSelectedRoom(room);
        setModalTab(0);
        setOpenRoomModal(true);
    };

    const handleSeatMapClick = (room) => {
        setModalMode("edit");
        setSelectedRoom(room);
        setModalTab(1);
        setOpenRoomModal(true);
    };

    return (
        <div className="flex flex-col gap-4">
            <RoomModal
                open={openRoomModal}
                onClose={() => setOpenRoomModal(false)}
                roomData={selectedRoom}
                mode={modalMode}
                cinemaId={cinemaId}
                cinemaName={cinemaName}
                initialTab={modalTab}
            />

            {/* Toolbar: Count & Add Button */}
            <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                    <MeetingRoomOutlinedIcon sx={{ fontSize: 18 }} className="text-[#1d5fbf]" />
                    <span className="text-xs font-semibold text-[#131416] tabular-nums">
                        Danh sách phòng máy ({rooms.length} phòng)
                    </span>
                </div>

                <button
                    type="button"
                    onClick={handleAddClick}
                    className="h-8 px-3 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                    <AddCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                    <span>Thêm phòng chiếu</span>
                </button>
            </div>

            {/* Room Cards Grid */}
            <div className="max-h-[460px] overflow-y-auto pr-1">
                {rooms.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                        {rooms.map((room) => {
                            const roomType = room.type || room.roomType || "2D";
                            const isImax = roomType === "IMAX";
                            const isVip = roomType === "VIP";

                            return (
                                <div
                                    key={room.id}
                                    className="p-4 rounded-lg bg-white border border-[#e8eaec] hover:border-[#cdced1] transition-colors flex flex-col justify-between group"
                                >
                                    <div>
                                        {/* Header: Name & Type */}
                                        <div className="flex items-start justify-between gap-2">
                                            <h4 className="text-xs font-semibold text-[#131416] group-hover:text-[#1d5fbf] transition-colors line-clamp-1" title={room.name}>
                                                {room.name}
                                            </h4>
                                            <span
                                                className={`text-[11px] font-medium px-2 py-0.5 rounded border shrink-0 ${
                                                    isImax
                                                        ? "bg-[#eef4fc] text-[#1d5fbf] border-[#1d5fbf]/20"
                                                        : isVip
                                                        ? "bg-[#fffbeb] text-[#92400e] border-[#a86f0c]/25"
                                                        : "bg-[#f4f6f8] text-[#131416] border-[#e8eaec]"
                                                }`}
                                            >
                                                {getRoomTypeLabel(roomType)}
                                            </span>
                                        </div>

                                        {/* Specs: Seat count & Status */}
                                        <div className="flex items-center gap-3 mt-3 text-xs text-[#5d5f60] tabular-nums">
                                            <span className="flex items-center gap-1 font-medium">
                                                <EventSeatOutlinedIcon sx={{ fontSize: 14 }} className="text-[#5d5f60]" />
                                                <span>{room.seatCount || room.totalSeats || 150} ghế</span>
                                            </span>

                                            <span className="flex items-center gap-1 font-medium text-[11px]">
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full ${
                                                        room.status === "ACTIVE"
                                                            ? "bg-[#1e7b4f]"
                                                            : room.status === "MAINTENANCE"
                                                            ? "bg-[#a86f0c]"
                                                            : "bg-[#5d5f60]"
                                                    }`}
                                                />
                                                <span>{getRoomStatusLabel(room.status)}</span>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Action buttons */}
                                    <div className="border-t border-[#f0f1f2] pt-3 mt-3 flex items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleSeatMapClick(room)}
                                            className="h-7 px-2.5 rounded-md bg-[#eef4fc] hover:bg-[#1d5fbf] text-[#1d5fbf] hover:text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <EventSeatOutlinedIcon sx={{ fontSize: 14 }} />
                                            <span>Sơ đồ ghế</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleEditClick(room)}
                                            className="h-7 px-2.5 rounded-md bg-[#f4f6f8] hover:bg-[#ebedee] text-[#131416] text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                            <EditOutlinedIcon sx={{ fontSize: 14 }} />
                                            <span>Cấu hình</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="py-12 flex flex-col items-center justify-center text-center rounded-lg bg-[#f9fbfc] border border-dashed border-[#e8eaec]">
                        <MeetingRoomOutlinedIcon sx={{ fontSize: 36 }} className="text-[#cdced1] mb-2" />
                        <h4 className="text-xs font-semibold text-[#131416]">Chưa có phòng chiếu nào</h4>
                        <p className="text-[11px] text-[#5d5f60] mt-0.5 mb-3">
                            Khởi tạo phòng máy đầu tiên cho cụm rạp này
                        </p>
                        <button
                            type="button"
                            onClick={handleAddClick}
                            className="h-8 px-3 rounded-md bg-[#1d5fbf] hover:bg-[#174ca0] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                            <AddCircleOutlineOutlinedIcon sx={{ fontSize: 15 }} />
                            <span>Thêm phòng ngay</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}