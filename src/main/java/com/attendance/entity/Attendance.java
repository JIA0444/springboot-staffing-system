package com.attendance.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalTime;
import java.time.LocalDate;

@Data
@TableName("attendance")
public class Attendance {
    @TableId(type = IdType.AUTO)
    private Integer id;
    private Integer empId;
    private LocalTime clockIn;
    private LocalTime clockOut;
    private LocalDate attendDate;
    private Integer attendStatus;
    private String remark;
}

