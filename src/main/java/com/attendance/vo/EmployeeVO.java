package com.attendance.vo;

import com.attendance.entity.Employee;

import lombok.Data;

@Data
public class EmployeeVO extends Employee {
    private String deptName;
    private String roleName;
}
