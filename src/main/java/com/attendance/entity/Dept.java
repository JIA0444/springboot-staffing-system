package com.attendance.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("dept")
public class Dept {

    @TableId(type = IdType.AUTO)
    private Integer id;
    private String deptName;
    private String deptDesc;
    private LocalDateTime createTime;
}