package com.attendance.vo;

import com.attendance.entity.Attendance;

import lombok.Data;

@Data
public class AttendanceVO extends Attendance {
    private String empName;
}
