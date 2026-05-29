package com.attendance.vo;

import com.attendance.entity.Leave;

import lombok.Data;

@Data
public class LeaveVO extends Leave {
    private String empName;
}
