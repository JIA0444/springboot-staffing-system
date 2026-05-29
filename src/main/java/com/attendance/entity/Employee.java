package com.attendance.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@TableName("employee")
public class Employee {
    @TableId(type = IdType.AUTO)
    private Integer id;
    private String empNo;
    private String empName;
    private Integer gender;
    private String phone;
    private Integer deptId;
    private Integer roleId;
    private String password;
    private LocalDate entryDate;
    private Integer status;
}
